import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Heart, MessageCircle, X, Send } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { apiRequest, queryClient } from '@/lib/queryClient';

interface FullBlogPostProps {
  postId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

interface FullPost {
  id: string;
  title: string;
  content: string;
  summary: string;
  image?: string | null;
  tags?: string[] | null;
  likes: number;
  commentsEnabled: boolean;
  createdAt: string;
  author: {
    id: string;
    username: string;
    fullName: string | null;
    avatar: string | null;
  };
}

interface Comment {
  id: string;
  content: string;
  likes: number;
  createdAt: string;
  author: {
    id: string;
    username: string;
    fullName: string | null;
    avatar: string | null;
  };
}

export default function FullBlogPost({ postId, isOpen, onClose }: FullBlogPostProps) {
  const { isAuthenticated } = useAuth();
  const [newComment, setNewComment] = useState('');
  const [isLiked, setIsLiked] = useState(false);

  // Demo user header for authentication  
  const getAuthHeaders = () => ({
    'x-demo-user-id': '1' // Demo user ID - в реальном приложении получаем из контекста
  });

  // Fetch post data
  const { data: post, isLoading: postLoading } = useQuery<FullPost>({
    queryKey: ['/api/posts', postId],
    enabled: !!postId && isOpen && isAuthenticated,
    queryFn: async () => {
      const response = await fetch(`/api/posts/${postId}`, {
        headers: getAuthHeaders()
      });
      if (!response.ok) {
        throw new Error('Ошибка загрузки поста');
      }
      return response.json();
    }
  });

  // Fetch comments
  const { data: comments = [] } = useQuery<Comment[]>({
    queryKey: ['/api/posts', postId, 'comments'],
    enabled: !!postId && isOpen && isAuthenticated,
    queryFn: async () => {
      const response = await fetch(`/api/posts/${postId}/comments`, {
        headers: getAuthHeaders()
      });
      if (!response.ok) {
        throw new Error('Ошибка загрузки комментариев');
      }
      return response.json();
    }
  });

  // Add comment mutation
  const addCommentMutation = useMutation({
    mutationFn: (content: string) => 
      fetch(`/api/posts/${postId}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content,
          authorId: 'current-user-id' // В реальном приложении получаем из контекста
        })
      }).then(res => {
        if (!res.ok) throw new Error('Ошибка создания комментария');
        return res.json();
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/posts', postId, 'comments'] });
      setNewComment('');
    }
  });

  const handleAddComment = () => {
    if (!newComment.trim()) return;
    addCommentMutation.mutate(newComment);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleAddComment();
    }
  };

  const renderMarkdownContent = (content: string) => {
    const lines = content.split('\n');
    return lines.map((line, index) => {
      const trimmed = line.trim();
      
      if (trimmed.startsWith('# ')) {
        return <h1 key={index} className="text-3xl font-bold mt-6 mb-4">{trimmed.slice(2)}</h1>;
      } else if (trimmed.startsWith('## ')) {
        return <h2 key={index} className="text-2xl font-semibold mt-5 mb-3">{trimmed.slice(3)}</h2>;
      } else if (trimmed.startsWith('### ')) {
        return <h3 key={index} className="text-xl font-medium mt-4 mb-2">{trimmed.slice(4)}</h3>;
      } else if (trimmed.startsWith('- ')) {
        return <li key={index} className="ml-4 list-disc">{trimmed.slice(2)}</li>;
      } else if (trimmed.includes('**') && trimmed.includes('**')) {
        const boldContent = trimmed.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        return <p key={index} className="mb-2" dangerouslySetInnerHTML={{ __html: boldContent }} />;
      } else if (trimmed === '') {
        return <br key={index} />;
      } else {
        return <p key={index} className="mb-2 leading-relaxed">{trimmed}</p>;
      }
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!isAuthenticated) {
    return (
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Требуется авторизация</DialogTitle>
          </DialogHeader>
          <div className="text-center py-4">
            <p className="text-muted-foreground mb-4">
              Для просмотра полных статей необходимо войти в систему
            </p>
            <Button onClick={onClose} variant="outline">
              Закрыть
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl h-[90vh] p-0">
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b">
            <DialogTitle className="text-xl font-semibold">
              {post?.title || 'Загрузка...'}
            </DialogTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              data-testid="button-close-full-post"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {postLoading ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                <p className="text-muted-foreground">Загрузка статьи...</p>
              </div>
            </div>
          ) : post ? (
            <div className="flex-1 flex">
              {/* Article content */}
              <div className="flex-1 p-6">
                <ScrollArea className="h-full">
                  {/* Author info */}
                  <div className="flex items-center gap-3 mb-6">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={post.author.avatar || undefined} alt={post.author.fullName || post.author.username} />
                      <AvatarFallback>
                        {(post.author.fullName || post.author.username).split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="font-semibold">{post.author.fullName || post.author.username}</h3>
                      <p className="text-sm text-muted-foreground">@{post.author.username}</p>
                      <p className="text-sm text-muted-foreground">{formatDate(post.createdAt)}</p>
                    </div>
                  </div>

                  {/* Tags */}
                  {post.tags && post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-6">
                      {post.tags.map((tag, index) => (
                        <Badge key={index} variant="secondary" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}

                  {/* Image */}
                  {post.image && (
                    <div className="mb-6">
                      <img 
                        src={post.image} 
                        alt="Post image" 
                        className="w-full rounded-lg max-h-96 object-cover"
                      />
                    </div>
                  )}

                  {/* Content */}
                  <div className="prose prose-gray max-w-none mb-6">
                    {renderMarkdownContent(post.content)}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-4 py-4 border-y">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsLiked(!isLiked)}
                      className={`gap-2 ${isLiked ? 'text-red-500' : ''}`}
                      data-testid="button-like-full-post"
                    >
                      <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                      {post.likes + (isLiked ? 1 : 0)}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-2"
                      data-testid="button-comments-count"
                    >
                      <MessageCircle className="h-4 w-4" />
                      {comments.length}
                    </Button>
                  </div>
                </ScrollArea>
              </div>

              {/* Comments sidebar */}
              {post.commentsEnabled && (
                <div className="w-80 border-l flex flex-col">
                  <div className="p-4 border-b">
                    <h3 className="font-semibold">Комментарии ({comments.length})</h3>
                  </div>

                  {/* Comments list */}
                  <ScrollArea className="flex-1 p-4">
                    <div className="space-y-4">
                      {comments.map(comment => (
                        <Card key={comment.id} className="p-3">
                          <div className="flex gap-3">
                            <Avatar className="h-8 w-8 flex-shrink-0">
                              <AvatarImage src={comment.author.avatar || undefined} alt={comment.author.fullName || comment.author.username} />
                              <AvatarFallback>
                                {(comment.author.fullName || comment.author.username)[0]}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="font-medium text-sm truncate">
                                  {comment.author.fullName || comment.author.username}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {formatDate(comment.createdAt)}
                                </span>
                              </div>
                              <p className="text-sm mb-2">{comment.content}</p>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 px-2 text-xs gap-1"
                                data-testid={`button-like-comment-${comment.id}`}
                              >
                                <Heart className="h-3 w-3" />
                                {comment.likes}
                              </Button>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </ScrollArea>

                  {/* Add comment */}
                  <div className="p-4 border-t">
                    <Textarea
                      placeholder="Напишите комментарий..."
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      onKeyPress={handleKeyPress}
                      className="mb-2 min-h-[60px] resize-none"
                      data-testid="textarea-new-comment"
                    />
                    <Button
                      onClick={handleAddComment}
                      disabled={!newComment.trim() || addCommentMutation.isPending}
                      size="sm"
                      className="w-full gap-2"
                      data-testid="button-add-comment"
                    >
                      <Send className="h-3 w-3" />
                      {addCommentMutation.isPending ? 'Отправка...' : 'Отправить'}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <p className="text-muted-foreground">Статья не найдена</p>
                <Button onClick={onClose} variant="outline" className="mt-4">
                  Закрыть
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}