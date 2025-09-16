import { type User, type InsertUser, type Post, type InsertPost, type Comment, type InsertComment } from "@shared/schema";
import { randomUUID } from "crypto";

// modify the interface with any CRUD methods
// you might need

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Posts
  getAllPosts(): Promise<(Post & { author: User })[]>;
  getPost(id: string): Promise<(Post & { author: User }) | undefined>;
  createPost(post: InsertPost): Promise<Post>;
  updatePost(id: string, updates: Partial<InsertPost>): Promise<Post | undefined>;
  deletePost(id: string): Promise<boolean>;
  
  // Comments
  getCommentsByPost(postId: string): Promise<(Comment & { author: User })[]>;
  createComment(comment: InsertComment): Promise<Comment>;
  updateComment(id: string, updates: Partial<InsertComment>): Promise<Comment | undefined>;
  deleteComment(id: string): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private posts: Map<string, Post>;
  private comments: Map<string, Comment>;

  constructor() {
    this.users = new Map();
    this.posts = new Map();
    this.comments = new Map();
    
    // Initialize with demo data
    this.initializeDemoData();
  }

  private initializeDemoData() {
    // Demo users
    const demoUsers: User[] = [
      { id: '1', username: 'alexey_dev', password: 'demo', fullName: 'Алексей Иванов', avatar: '/assets/avatar1.jpg', isAdmin: false },
      { id: '2', username: 'maria_tech', password: 'demo', fullName: 'Мария Петрова', avatar: '/assets/avatar2.jpg', isAdmin: false },
      { id: '3', username: 'dmitry_pm', password: 'demo', fullName: 'Дмитрий Козлов', avatar: '/assets/avatar3.jpg', isAdmin: false },
      { id: '4', username: 'elena_mobile', password: 'demo', fullName: 'Елена Смирнова', avatar: '/assets/avatar4.jpg', isAdmin: false },
      { id: 'admin', username: 'admin', password: 'admin', fullName: 'Администратор', avatar: '/assets/admin-avatar.jpg', isAdmin: true },
    ];
    
    demoUsers.forEach(user => this.users.set(user.id, user));

    // Demo posts
    const demoPosts: Post[] = [
      {
        id: '1',
        authorId: '1',
        title: 'Основы создания современных пользовательских интерфейсов',
        summary: 'В этой статье мы разберем основные принципы создания современных пользовательских интерфейсов. Рассмотрим популярные библиотеки и инструменты для повышения эффективности работы программистов.',
        content: `# Основы создания современных пользовательских интерфейсов

## Введение

Создание качественных пользовательских интерфейсов — это искусство, которое требует глубокого понимания потребностей пользователей и современных технологий.

## Основные принципы

### 1. Простота и ясность
Интерфейс должен быть интуитивно понятным. Пользователь не должен думать о том, как использовать ваш продукт.

### 2. Консистентность
Единообразие в дизайне создает ощущение стабильности и профессионализма.

### 3. Обратная связь
Система должна информировать пользователя о результате его действий.

## Популярные инструменты

- **React** - библиотека для создания пользовательских интерфейсов
- **Tailwind CSS** - утилитарный CSS-фреймворк
- **Figma** - инструмент для дизайна и прототипирования

## Заключение

Создание хороших интерфейсов требует практики и постоянного обучения. Важно всегда думать о пользователе.`,
        image: null,
        tags: ['React', 'UI/UX', 'Frontend'],
        likes: 42,
        commentsEnabled: true,
        createdAt: new Date('2024-12-16T10:00:00Z'),
      },
      {
        id: '2',
        authorId: '2',
        title: 'Искусственный интеллект в 2025: новые возможности',
        summary: 'Искусственный интеллект в 2025: новые возможности. Обзор последних достижений в области ИИ и их влияние на различные сферы жизни. Рассматриваем практические применения машинного обучения...',
        content: `# Искусственный интеллект в 2025: новые возможности

## Современное состояние ИИ

2025 год стал переломным для развития искусственного интеллекта. Технологии, которые еще недавно казались фантастикой, становятся повседневной реальностью.

## Ключевые достижения

### Большие языковые модели
- Улучшенное понимание контекста
- Многоязычная поддержка
- Специализированные модели для отраслей

### Компьютерное зрение
- Распознавание объектов в реальном времени
- Медицинская диагностика
- Автономный транспорт

## Влияние на различные сферы

### Образование
ИИ персонализирует процесс обучения, адаптируясь под потребности каждого студента.

### Медицина
Точная диагностика и предсказательная аналитика спасают жизни.

### Бизнес
Автоматизация рутинных задач позволяет сосредоточиться на творческой работе.

## Вызовы и перспективы

Несмотря на впечатляющий прогресс, остаются вопросы этики, безопасности и влияния на рынок труда.`,
        image: null,
        tags: ['ИИ', 'ML', 'Технологии'],
        likes: 87,
        commentsEnabled: true,
        createdAt: new Date('2024-12-16T08:00:00Z'),
      }
    ];
    
    demoPosts.forEach(post => this.posts.set(post.id, post));

    // Demo comments
    const demoComments: Comment[] = [
      {
        id: '1',
        postId: '1',
        authorId: '2',
        content: 'Отличная статья! Особенно понравился раздел о консистентности в дизайне.',
        likes: 5,
        createdAt: new Date('2024-12-16T11:00:00Z'),
      },
      {
        id: '2',
        postId: '1',
        authorId: '3',
        content: 'Согласен с автором. Простота — это основа хорошего UX.',
        likes: 3,
        createdAt: new Date('2024-12-16T11:30:00Z'),
      },
      {
        id: '3',
        postId: '2',
        authorId: '1',
        content: 'Интересно, как ИИ будет развиваться дальше. Статья очень актуальная!',
        likes: 8,
        createdAt: new Date('2024-12-16T09:00:00Z'),
      }
    ];
    
    demoComments.forEach(comment => this.comments.set(comment.id, comment));
  }

  // Users
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      id, 
      username: insertUser.username,
      password: insertUser.password,
      fullName: insertUser.fullName ?? null,
      avatar: insertUser.avatar ?? null,
      isAdmin: false 
    };
    this.users.set(id, user);
    return user;
  }

  // Posts
  async getAllPosts(): Promise<(Post & { author: User })[]> {
    const posts = Array.from(this.posts.values())
      .map(post => {
        const author = this.users.get(post.authorId);
        return author ? { ...post, author } : null;
      })
      .filter(Boolean)
      .sort((a, b) => b!.createdAt!.getTime() - a!.createdAt!.getTime());
    
    return posts as (Post & { author: User })[];
  }

  async getPost(id: string): Promise<(Post & { author: User }) | undefined> {
    const post = this.posts.get(id);
    if (!post) return undefined;
    
    const author = this.users.get(post.authorId);
    return author ? { ...post, author } : undefined;
  }

  async createPost(insertPost: InsertPost): Promise<Post> {
    const id = randomUUID();
    const post: Post = { 
      id,
      authorId: insertPost.authorId,
      title: insertPost.title,
      content: insertPost.content,
      summary: insertPost.summary,
      image: insertPost.image ?? null,
      tags: insertPost.tags ?? null,
      likes: 0,
      commentsEnabled: insertPost.commentsEnabled ?? true,
      createdAt: new Date() 
    };
    this.posts.set(id, post);
    return post;
  }

  async updatePost(id: string, updates: Partial<InsertPost>): Promise<Post | undefined> {
    const post = this.posts.get(id);
    if (!post) return undefined;
    
    const updatedPost = { ...post, ...updates };
    this.posts.set(id, updatedPost);
    return updatedPost;
  }

  async deletePost(id: string): Promise<boolean> {
    return this.posts.delete(id);
  }

  // Comments
  async getCommentsByPost(postId: string): Promise<(Comment & { author: User })[]> {
    const comments = Array.from(this.comments.values())
      .filter(comment => comment.postId === postId)
      .map(comment => {
        const author = this.users.get(comment.authorId);
        return author ? { ...comment, author } : null;
      })
      .filter(Boolean)
      .sort((a, b) => a!.createdAt!.getTime() - b!.createdAt!.getTime());
    
    return comments as (Comment & { author: User })[];
  }

  async createComment(insertComment: InsertComment): Promise<Comment> {
    const id = randomUUID();
    const comment: Comment = { 
      ...insertComment, 
      id, 
      likes: 0,
      createdAt: new Date() 
    };
    this.comments.set(id, comment);
    return comment;
  }

  async updateComment(id: string, updates: Partial<InsertComment>): Promise<Comment | undefined> {
    const comment = this.comments.get(id);
    if (!comment) return undefined;
    
    const updatedComment = { ...comment, ...updates };
    this.comments.set(id, updatedComment);
    return updatedComment;
  }

  async deleteComment(id: string): Promise<boolean> {
    return this.comments.delete(id);
  }
}

export const storage = new MemStorage();
