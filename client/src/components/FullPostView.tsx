import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Heart, MessageCircle, Share, ArrowLeft } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { formatDistanceToNow } from 'date-fns';
import { ru } from 'date-fns/locale';
import { useLocation } from 'wouter';

interface FullPostViewProps {
  postId: string;
  onBack?: () => void;
}

interface Author {
  id: string;
  username: string;
  displayName?: string | null;
  avatar?: string | null;
}

interface Comment {
  id: string;
  content: string;
  authorId: string;
  postId: string;
  createdAt: string;
  author: Author;
}

interface Post {
  id: string;
  title: string;
  content: string;
  excerpt?: string | null;
  authorId: string;
  createdAt: string;
  updatedAt: string;
  tags?: string[] | null;
  commentsEnabled: boolean;
  published: boolean;
  likesCount: string;
  image?: string | null;
  author: Author;
  comments: Comment[];
}

export default function FullPostView({ postId, onBack }: FullPostViewProps) {
  const [newComment, setNewComment] = useState('');
  const [isLiked, setIsLiked] = useState(false);
  const [location, navigate] = useLocation();
  const queryClient = useQueryClient();

  // Получение поста с комментариями
  const { data: post, isLoading, error } = useQuery<Post>({
    queryKey: ['/api/posts', postId],
    enabled: !!postId,
  });

  // Мутация для добавления комментария
  const addCommentMutation = useMutation({
    mutationFn: async (content: string) => {
      const response = await apiRequest('POST', `/api/posts/${postId}/comments`, {
        content,
        authorId: 'demo-user-id', // TODO: получать из контекста аутентификации
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/posts', postId] });
      setNewComment('');
    },
  });

  // Мутация для лайка
  const likeMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', `/api/posts/${postId}/like`, {
        userId: 'demo-user-id', // TODO: получать из контекста аутентификации
      });
      return response.json();
    },
    onSuccess: (data: any) => {
      setIsLiked(data.liked);
      queryClient.invalidateQueries({ queryKey: ['/api/posts', postId] });
    },
  });

  const handleAddComment = () => {
    if (newComment.trim()) {
      addCommentMutation.mutate(newComment.trim());
    }
  };

  const handleLike = () => {
    likeMutation.mutate();
  };

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      navigate('/');
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-muted rounded mb-4"></div>
          <div className="h-4 bg-muted rounded mb-2"></div>
          <div className="h-4 bg-muted rounded w-3/4"></div>
        </div>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <Button 
          variant="ghost" 
          onClick={handleBack}
          className="mb-4"
          data-testid="button-back"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Назад
        </Button>
        <Card>
          <CardContent className="p-6">
            <p className="text-center text-muted-foreground">
              Статья не найдена или произошла ошибка при загрузке
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const authorName = post.author.displayName || post.author.username;
  const formatDate = (dateString: string) => {
    return formatDistanceToNow(new Date(dateString), { 
      addSuffix: true, 
      locale: ru 
    });
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Кнопка назад */}
      <Button 
        variant="ghost" 
        onClick={handleBack}
        className="mb-4"
        data-testid="button-back"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Назад к ленте
      </Button>

      {/* Основная статья */}
      <Card className="hover-elevate">
        <CardHeader>
          {/* Информация об авторе */}
          <div className="flex items-center gap-3 mb-4">
            <Avatar className="h-12 w-12">
              <AvatarImage src={post.author.avatar || undefined} alt={authorName} />
              <AvatarFallback>{authorName.split(' ').map(n => n[0]).join('')}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold text-foreground" data-testid="text-author-name">
                  {authorName}
                </h3>
                <span className="text-sm text-muted-foreground">@{post.author.username}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <time data-testid="text-created-date">{formatDate(post.createdAt)}</time>
                {post.updatedAt !== post.createdAt && (
                  <>
                    <span>•</span>
                    <span data-testid="text-updated-date">
                      обновлено {formatDate(post.updatedAt)}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Заголовок статьи */}
          <h1 className="text-3xl font-bold text-foreground mb-4" data-testid="text-post-title">
            {post.title}
          </h1>

          {/* Теги */}
          {post.tags && post.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {post.tags.map((tag, index) => (
                <Badge 
                  key={index}
                  variant="secondary"
                  className="hover-elevate cursor-pointer"
                  data-testid={`tag-${index}`}
                >
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </CardHeader>

        <CardContent className="px-6 pb-6">
          {/* Изображение поста */}
          {post.image && (
            <div className="mb-6 rounded-lg overflow-hidden">
              <img 
                src={post.image} 
                alt={post.title}
                className="w-full h-auto"
                data-testid="img-post-image"
              />
            </div>
          )}

          {/* Содержимое статьи */}
          <div className="prose prose-gray dark:prose-invert max-w-none mb-6">
            <div 
              className="text-foreground leading-relaxed whitespace-pre-wrap"
              data-testid="text-post-content"
            >
              {post.content}
            </div>
          </div>

          {/* Действия с постом */}
          <div className="flex items-center justify-between pt-4 border-t">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLike}
                className={`gap-2 hover-elevate ${isLiked ? 'text-red-500' : ''}`}
                disabled={likeMutation.isPending}
                data-testid={`button-like-${post.id}`}
              >
                <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                {post.likesCount}
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                className="gap-2 hover-elevate"
                data-testid={`button-comment-${post.id}`}
              >
                <MessageCircle className="h-4 w-4" />
                {post.comments.length}
              </Button>

              <Button
                variant="ghost"
                size="sm"
                className="gap-2 hover-elevate ml-auto"
                data-testid={`button-share-${post.id}`}
              >
                <Share className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Комментарии */}
      <Card>
        <CardHeader>
          <h2 className="text-xl font-semibold" data-testid="text-comments-title">
            Комментарии ({post.comments.length})
          </h2>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Форма добавления комментария */}
          {post.commentsEnabled ? (
            <div className="space-y-4">
              <Textarea
                placeholder="Написать комментарий..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="resize-none"
                data-testid="textarea-new-comment"
              />
              <Button
                onClick={handleAddComment}
                disabled={!newComment.trim() || addCommentMutation.isPending}
                data-testid="button-add-comment"
              >
                {addCommentMutation.isPending ? 'Добавление...' : 'Добавить комментарий'}
              </Button>
              <Separator />
            </div>
          ) : (
            <div className="text-center text-muted-foreground py-4">
              Комментарии к этой статье отключены
            </div>
          )}

          {/* Список комментариев */}
          {post.comments.length > 0 ? (
            <div className="space-y-4">
              {post.comments.map((comment) => {
                const commentAuthorName = comment.author.displayName || comment.author.username;
                return (
                  <div key={comment.id} className="space-y-2" data-testid={`comment-${comment.id}`}>
                    <div className="flex items-start gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={comment.author.avatar || undefined} alt={commentAuthorName} />
                        <AvatarFallback className="text-xs">
                          {commentAuthorName.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm" data-testid={`text-comment-author-${comment.id}`}>
                            {commentAuthorName}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            @{comment.author.username}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            •
                          </span>
                          <time className="text-xs text-muted-foreground" data-testid={`text-comment-date-${comment.id}`}>
                            {formatDate(comment.createdAt)}
                          </time>
                        </div>
                        <p className="text-sm text-foreground" data-testid={`text-comment-content-${comment.id}`}>
                          {comment.content}
                        </p>
                      </div>
                    </div>
                    <Separator className="ml-11" />
                  </div>
                );
              })}
            </div>
          ) : post.commentsEnabled ? (
            <div className="text-center text-muted-foreground py-8">
              Пока нет комментариев. Станьте первым!
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}