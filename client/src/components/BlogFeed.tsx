import { useQuery } from '@tanstack/react-query';
import BlogPost from './BlogPost';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { formatDistanceToNow } from 'date-fns';
import { ru } from 'date-fns/locale';

interface BlogFeedProps {
  className?: string;
}

interface Author {
  id: string;
  username: string;
  displayName?: string | null;
  avatar?: string | null;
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
}

export default function BlogFeed({ className = '' }: BlogFeedProps) {
  const { data: posts, isLoading, error } = useQuery<Post[]>({
    queryKey: ['/api/posts'],
  });

  if (isLoading) {
    return (
      <div className={`space-y-6 ${className}`}>
        {Array.from({ length: 3 }).map((_, index) => (
          <Card key={index}>
            <CardContent className="p-6">
              <div className="flex items-start gap-3 mb-4">
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-32" />
                </div>
              </div>
              <div className="space-y-2 mb-4">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
              </div>
              <div className="flex gap-2 mb-4">
                <Skeleton className="h-6 w-16" />
                <Skeleton className="h-6 w-20" />
                <Skeleton className="h-6 w-18" />
              </div>
              <div className="flex gap-4">
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-8 w-16" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className={`${className}`}>
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">
              Ошибка при загрузке постов. Попробуйте обновить страницу.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!posts || posts.length === 0) {
    return (
      <div className={`${className}`}>
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">
              Пока нет постов в блоге
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const formatPostForBlogPost = (post: Post) => {
    const authorName = post.author.displayName || post.author.username;
    const timestamp = formatDistanceToNow(new Date(post.createdAt), { 
      addSuffix: true, 
      locale: ru 
    });

    return {
      id: post.id,
      title: post.title,
      author: authorName,
      username: post.author.username,
      avatar: post.author.avatar || '/assets/default-avatar.jpg',
      content: post.excerpt || post.content.slice(0, 200) + '...',
      timestamp,
      likes: parseInt(post.likesCount) || 0,
      comments: 0, // Будет получено отдельно если нужно
      reposts: 0, // Пока не реализовано
      image: post.image || undefined,
      tags: post.tags || []
    };
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {posts.map(post => (
        <BlogPost key={post.id} {...formatPostForBlogPost(post)} />
      ))}
    </div>
  );
}