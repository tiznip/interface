import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ChevronLeft, ChevronRight, Maximize2, Minimize2, Send, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface Message {
  id: string;
  author: string;
  avatar: string;
  content: string;
  timestamp: string;
  isOwn: boolean;
}

interface MessengerSidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onFullscreen: () => void;
  onClose: () => void;
}

export default function MessengerSidebar({ 
  isCollapsed, 
  onToggleCollapse, 
  onFullscreen, 
  onClose 
}: MessengerSidebarProps) {
  const { isAuthenticated } = useAuth();
  const [newMessage, setNewMessage] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    // todo: remove mock functionality - demo messages
    {
      id: '1',
      author: 'Анна Волкова',
      avatar: '/assets/avatar-anna.jpg',
      content: 'Отличная статья про React! Очень помогла разобраться с хуками',
      timestamp: '14:23',
      isOwn: false
    },
    {
      id: '2',
      author: 'Вы',
      avatar: '/assets/avatar-you.jpg',
      content: 'Спасибо! Рад что понравилось 😊',
      timestamp: '14:25',
      isOwn: true
    },
    {
      id: '3',
      author: 'Игорь Петров',
      avatar: '/assets/avatar-igor.jpg',
      content: 'Кто-нибудь пробовал новую версию NextJS?',
      timestamp: '14:27',
      isOwn: false
    }
  ]);

  const handleSendMessage = () => {
    if (!newMessage.trim()) return;
    
    const message: Message = {
      id: Date.now().toString(),
      author: 'Вы',
      avatar: '/assets/avatar-you.jpg',
      content: newMessage,
      timestamp: new Date().toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' }),
      isOwn: true
    };
    
    setMessages(prev => [...prev, message]);
    setNewMessage('');
    console.log('Message sent:', newMessage);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (isCollapsed) {
    return (
      <div className="fixed right-4 bottom-4 z-40">
        <Button
          variant="default"
          size="icon"
          onClick={onToggleCollapse}
          data-testid="button-expand-messenger"
          className="h-12 w-12 rounded-full shadow-lg"
        >
          <ChevronLeft className="h-6 w-6" />
        </Button>
      </div>
    );
  }

  return (
    <Card className="fixed right-4 top-20 bottom-4 w-80 z-40 flex flex-col shadow-lg">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-lg">
          {isAuthenticated ? 'Сообщения' : 'Общий чат'}
        </CardTitle>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={onFullscreen}
            data-testid="button-fullscreen-messenger"
            className="h-8 w-8"
          >
            <Maximize2 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleCollapse}
            data-testid="button-collapse-messenger"
            className="h-8 w-8"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            data-testid="button-close-messenger"
            className="h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col flex-1 p-4 pt-2">
        {/* Messages */}
        <ScrollArea className="flex-1 mb-4">
          <div className="space-y-3">
            {messages.map(message => (
              <div
                key={message.id}
                className={`flex gap-2 ${message.isOwn ? 'flex-row-reverse' : ''}`}
              >
                <Avatar className="h-8 w-8 flex-shrink-0">
                  <AvatarImage src={message.avatar} alt={message.author} />
                  <AvatarFallback>{message.author[0]}</AvatarFallback>
                </Avatar>
                <div className={`flex flex-col ${message.isOwn ? 'items-end' : ''}`}>
                  <div className={`px-3 py-2 rounded-lg max-w-[200px] ${
                    message.isOwn 
                      ? 'bg-primary text-primary-foreground' 
                      : 'bg-muted'
                  }`}>
                    <p className="text-sm">{message.content}</p>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-muted-foreground">{message.author}</span>
                    <span className="text-xs text-muted-foreground">•</span>
                    <span className="text-xs text-muted-foreground">{message.timestamp}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>

        {/* Message input */}
        {isAuthenticated ? (
          <div className="flex gap-2">
            <Input
              placeholder="Введите сообщение..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              data-testid="input-message"
              className="flex-1"
            />
            <Button
              size="icon"
              onClick={handleSendMessage}
              disabled={!newMessage.trim()}
              data-testid="button-send-message"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <div className="text-center p-3 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">
              Войдите, чтобы отправлять сообщения
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}