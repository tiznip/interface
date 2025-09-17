import { useParams } from 'wouter';
import FullPostView from '@/components/FullPostView';

export default function PostViewPage() {
  const params = useParams();
  const postId = params.id;

  if (!postId) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="text-center text-muted-foreground">
          Идентификатор поста не указан
        </div>
      </div>
    );
  }

  return <FullPostView postId={postId} />;
}