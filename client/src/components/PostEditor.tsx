import { useState, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { insertPostSchema } from '@shared/schema';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { 
  Bold, 
  Italic, 
  Underline, 
  List, 
  ListOrdered, 
  Quote, 
  Link, 
  Image as ImageIcon, 
  Eye, 
  Save,
  X,
  Plus
} from 'lucide-react';

// Расширяем схему для UI - принимаем теги как строку для удобства формы
const postEditorSchema = insertPostSchema.extend({
  title: z.string().min(1, 'Заголовок обязателен').max(200, 'Заголовок слишком длинный'),
  content: z.string().min(10, 'Содержимое должно быть не менее 10 символов'),
  tags: z.array(z.string()).optional(), // В форме работаем с массивом тегов
});

type PostEditorForm = z.infer<typeof postEditorSchema>;

interface PostEditorProps {
  onClose?: () => void;
  onSaved?: () => void;
  initialData?: Partial<PostEditorForm>;
  mode?: 'create' | 'edit';
  postId?: string;
}

export default function PostEditor({ 
  onClose, 
  onSaved, 
  initialData, 
  mode = 'create',
  postId 
}: PostEditorProps) {
  const [activeTab, setActiveTab] = useState<'write' | 'preview'>('write');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(
    initialData?.tags || []
  );
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<PostEditorForm>({
    resolver: zodResolver(postEditorSchema),
    defaultValues: {
      title: initialData?.title || '',
      content: initialData?.content || '',
      excerpt: initialData?.excerpt || '',
      tags: initialData?.tags || [],
      image: initialData?.image || '',
      commentsEnabled: initialData?.commentsEnabled ?? true,
      published: initialData?.published ?? true,
      authorId: 'demo-user-id' // TODO: получать из контекста аутентификации
    }
  });

  const saveMutation = useMutation({
    mutationFn: async (data: PostEditorForm) => {
      const payload = {
        ...data,
        tags: tags.length > 0 ? tags : null
      };
      
      if (mode === 'edit' && postId) {
        return apiRequest('PUT', `/api/posts/${postId}`, payload);
      } else {
        return apiRequest('POST', '/api/posts', payload);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/posts'] });
      if (postId) {
        queryClient.invalidateQueries({ queryKey: ['/api/posts', postId] });
      }
      toast({
        title: mode === 'edit' ? 'Пост обновлен' : 'Пост создан',
        description: 'Ваш пост успешно сохранен'
      });
      onSaved?.();
    },
    onError: (error: any) => {
      toast({
        title: 'Ошибка',
        description: error.message || 'Не удалось сохранить пост',
        variant: 'destructive'
      });
    }
  });

  const insertFormatting = (before: string, after: string = '') => {
    const textarea = document.querySelector('[data-testid="textarea-content"]') as HTMLTextAreaElement;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = textarea.value.substring(start, end);
    const beforeText = textarea.value.substring(0, start);
    const afterText = textarea.value.substring(end);

    const newText = beforeText + before + selectedText + after + afterText;
    form.setValue('content', newText);

    // Восстанавливаем фокус и позицию курсора
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(
        start + before.length, 
        start + before.length + selectedText.length
      );
    }, 0);
  };

  const addTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleSubmit = (data: PostEditorForm) => {
    saveMutation.mutate(data);
  };

  const renderPreview = () => {
    const content = form.watch('content');
    const title = form.watch('title');
    const image = form.watch('image');

    return (
      <div className="space-y-4">
        {title && (
          <h1 className="text-3xl font-bold text-card-foreground">{title}</h1>
        )}
        
        {image && (
          <div className="rounded-lg overflow-hidden">
            <img 
              src={image} 
              alt="Preview" 
              className="w-full h-auto max-h-96 object-cover"
            />
          </div>
        )}

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <Badge key={tag} variant="secondary">{tag}</Badge>
            ))}
          </div>
        )}

        <div className="prose prose-sm max-w-none">
          {content.split('\n').map((paragraph, index) => (
            <p key={index} className="mb-4 text-card-foreground leading-relaxed">
              {paragraph || '\u00A0'}
            </p>
          ))}
        </div>
      </div>
    );
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>
          {mode === 'edit' ? 'Редактировать пост' : 'Создать новый пост'}
        </CardTitle>
        {onClose && (
          <Button variant="ghost" size="sm" onClick={onClose} data-testid="button-close-editor">
            <X className="h-4 w-4" />
          </Button>
        )}
      </CardHeader>

      <CardContent>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
          {/* Заголовок */}
          <div>
            <Label htmlFor="title">Заголовок</Label>
            <Input
              id="title"
              data-testid="input-title"
              {...form.register('title')}
              placeholder="Введите заголовок поста..."
              className="mt-1"
            />
            {form.formState.errors.title && (
              <p className="text-sm text-red-500 mt-1">
                {form.formState.errors.title.message}
              </p>
            )}
          </div>

          {/* Изображение */}
          <div>
            <Label htmlFor="image">URL изображения (опционально)</Label>
            <Input
              id="image"
              data-testid="input-image"
              {...form.register('image')}
              placeholder="https://example.com/image.jpg"
              className="mt-1"
            />
          </div>

          {/* Теги */}
          <div>
            <Label>Теги</Label>
            <div className="mt-2 space-y-2">
              <div className="flex gap-2">
                <Input
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  placeholder="Добавить тег..."
                  className="flex-1"
                  data-testid="input-tag"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addTag();
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={addTag}
                  data-testid="button-add-tag"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <Badge 
                      key={tag} 
                      variant="secondary" 
                      className="cursor-pointer"
                      onClick={() => removeTag(tag)}
                      data-testid={`tag-${tag}`}
                    >
                      {tag}
                      <X className="h-3 w-3 ml-1" />
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Содержимое с редактором */}
          <div>
            <Label>Содержимое</Label>
            
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'write' | 'preview')} className="mt-2">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="write" data-testid="tab-write">Писать</TabsTrigger>
                <TabsTrigger value="preview" data-testid="tab-preview">Предпросмотр</TabsTrigger>
              </TabsList>
              
              <TabsContent value="write" className="space-y-2">
                {/* Панель инструментов */}
                <div className="flex flex-wrap gap-1 p-2 border rounded-md bg-muted">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => insertFormatting('**', '**')}
                    title="Жирный"
                    data-testid="button-bold"
                  >
                    <Bold className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => insertFormatting('*', '*')}
                    title="Курсив"
                    data-testid="button-italic"
                  >
                    <Italic className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => insertFormatting('~~', '~~')}
                    title="Зачеркнутый"
                    data-testid="button-underline"
                  >
                    <Underline className="h-4 w-4" />
                  </Button>
                  
                  <Separator orientation="vertical" className="mx-1 h-6" />
                  
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => insertFormatting('> ', '')}
                    title="Цитата"
                    data-testid="button-quote"
                  >
                    <Quote className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => insertFormatting('- ', '')}
                    title="Список"
                    data-testid="button-list"
                  >
                    <List className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => insertFormatting('1. ', '')}
                    title="Нумерованный список"
                    data-testid="button-ordered-list"
                  >
                    <ListOrdered className="h-4 w-4" />
                  </Button>
                  
                  <Separator orientation="vertical" className="mx-1 h-6" />
                  
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => insertFormatting('[', '](url)')}
                    title="Ссылка"
                    data-testid="button-link"
                  >
                    <Link className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => insertFormatting('![alt](', ')')}
                    title="Изображение"
                    data-testid="button-image"
                  >
                    <ImageIcon className="h-4 w-4" />
                  </Button>
                </div>
                
                <Textarea
                  {...form.register('content')}
                  placeholder="Напишите содержимое поста..."
                  className="min-h-[300px] font-mono text-sm"
                  data-testid="textarea-content"
                />
                {form.formState.errors.content && (
                  <p className="text-sm text-red-500">
                    {form.formState.errors.content.message}
                  </p>
                )}
              </TabsContent>
              
              <TabsContent value="preview" className="min-h-[300px] p-4 border rounded-md bg-background">
                {renderPreview()}
              </TabsContent>
            </Tabs>
          </div>

          {/* Краткое описание */}
          <div>
            <Label htmlFor="excerpt">Краткое описание (опционально)</Label>
            <Textarea
              id="excerpt"
              data-testid="textarea-excerpt"
              {...form.register('excerpt')}
              placeholder="Краткое описание для предварительного просмотра..."
              className="mt-1"
              rows={3}
            />
          </div>

          {/* Настройки поста */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Разрешить комментарии</Label>
                <p className="text-sm text-muted-foreground">
                  Пользователи смогут оставлять комментарии к этому посту
                </p>
              </div>
              <Switch
                checked={form.watch('commentsEnabled')}
                onCheckedChange={(checked) => form.setValue('commentsEnabled', checked)}
                data-testid="switch-comments"
              />
            </div>
            
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>Опубликовать</Label>
                <p className="text-sm text-muted-foreground">
                  Пост будет виден всем пользователям
                </p>
              </div>
              <Switch
                checked={form.watch('published')}
                onCheckedChange={(checked) => form.setValue('published', checked)}
                data-testid="switch-published"
              />
            </div>
          </div>

          {/* Кнопки */}
          <div className="flex justify-end gap-3">
            {onClose && (
              <Button type="button" variant="outline" onClick={onClose}>
                Отмена
              </Button>
            )}
            <Button 
              type="submit" 
              disabled={saveMutation.isPending}
              data-testid="button-save-post"
            >
              <Save className="h-4 w-4 mr-2" />
              {saveMutation.isPending 
                ? 'Сохранение...' 
                : (mode === 'edit' ? 'Обновить' : 'Создать пост')
              }
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}