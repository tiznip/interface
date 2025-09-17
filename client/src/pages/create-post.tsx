import PostEditor from '@/components/PostEditor';
import { useLocation } from 'wouter';

export default function CreatePostPage() {
  const [, navigate] = useLocation();

  const handlePostSaved = () => {
    // Перенаправляем на главную страницу блога
    navigate('/');
  };

  const handleClose = () => {
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <PostEditor 
          mode="create"
          onSaved={handlePostSaved}
          onClose={handleClose}
        />
      </div>
    </div>
  );
}