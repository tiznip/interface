import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertPostSchema, updatePostSchema, insertCommentSchema, insertLikeSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Posts API routes
  
  // GET /api/posts - получить все посты для ленты
  app.get("/api/posts", async (req: Request, res: Response) => {
    try {
      const posts = await storage.getAllPosts();
      
      // Обогащаем посты данными об авторах
      const enrichedPosts = await Promise.all(
        posts.map(async (post) => {
          const author = await storage.getUser(post.authorId);
          return {
            ...post,
            author: {
              id: author?.id,
              username: author?.username,
              displayName: author?.displayName,
              avatar: author?.avatar
            }
          };
        })
      );
      
      res.json(enrichedPosts);
    } catch (error) {
      res.status(500).json({ error: "Ошибка при получении постов" });
    }
  });

  // GET /api/posts/:id - получить конкретный пост
  app.get("/api/posts/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const post = await storage.getPost(id);
      
      if (!post) {
        return res.status(404).json({ error: "Пост не найден" });
      }
      
      const author = await storage.getUser(post.authorId);
      const comments = await storage.getCommentsByPost(id);
      
      // Обогащаем комментарии данными об авторах
      const enrichedComments = await Promise.all(
        comments.map(async (comment) => {
          const commentAuthor = await storage.getUser(comment.authorId);
          return {
            ...comment,
            author: {
              id: commentAuthor?.id,
              username: commentAuthor?.username,
              displayName: commentAuthor?.displayName,
              avatar: commentAuthor?.avatar
            }
          };
        })
      );
      
      res.json({
        ...post,
        author: {
          id: author?.id,
          username: author?.username,
          displayName: author?.displayName,
          avatar: author?.avatar
        },
        comments: enrichedComments
      });
    } catch (error) {
      res.status(500).json({ error: "Ошибка при получении поста" });
    }
  });

  // POST /api/posts - создать новый пост
  app.post("/api/posts", async (req: Request, res: Response) => {
    try {
      const validation = insertPostSchema.safeParse(req.body);
      
      if (!validation.success) {
        return res.status(400).json({ 
          error: "Неверные данные поста",
          details: validation.error.issues
        });
      }

      // Проверяем существование автора
      const author = await storage.getUser(validation.data.authorId);
      if (!author) {
        return res.status(404).json({ error: "Автор не найден" });
      }

      const post = await storage.createPost(validation.data);
      res.status(201).json(post);
    } catch (error) {
      res.status(500).json({ error: "Ошибка при создании поста" });
    }
  });

  // PUT /api/posts/:id - обновить пост
  app.put("/api/posts/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { userId, ...postData } = req.body;
      
      // Проверяем наличие userId для авторизации
      if (!userId) {
        return res.status(401).json({ error: "Необходима аутентификация" });
      }
      
      const validation = updatePostSchema.safeParse(postData);
      
      if (!validation.success) {
        return res.status(400).json({ 
          error: "Неверные данные поста",
          details: validation.error.issues
        });
      }

      // Проверяем существование поста
      const existingPost = await storage.getPost(id);
      if (!existingPost) {
        return res.status(404).json({ error: "Пост не найден" });
      }
      
      // Проверяем права на редактирование
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "Пользователь не найден" });
      }
      
      if (existingPost.authorId !== userId && user.role !== "admin") {
        return res.status(403).json({ error: "Недостаточно прав для редактирования этого поста" });
      }

      const post = await storage.updatePost(id, validation.data);
      res.json(post);
    } catch (error) {
      res.status(500).json({ error: "Ошибка при обновлении поста" });
    }
  });

  // DELETE /api/posts/:id - удалить пост
  app.delete("/api/posts/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { userId } = req.body;
      
      // Проверяем наличие userId для авторизации
      if (!userId) {
        return res.status(401).json({ error: "Необходима аутентификация" });
      }
      
      // Проверяем существование поста
      const existingPost = await storage.getPost(id);
      if (!existingPost) {
        return res.status(404).json({ error: "Пост не найден" });
      }
      
      // Проверяем права на удаление
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "Пользователь не найден" });
      }
      
      if (existingPost.authorId !== userId && user.role !== "admin") {
        return res.status(403).json({ error: "Недостаточно прав для удаления этого поста" });
      }
      
      const success = await storage.deletePost(id);
      res.json({ message: "Пост удален" });
    } catch (error) {
      res.status(500).json({ error: "Ошибка при удалении поста" });
    }
  });

  // GET /api/users/:id/posts - получить посты пользователя
  app.get("/api/users/:id/posts", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const posts = await storage.getPostsByAuthor(id);
      
      const enrichedPosts = await Promise.all(
        posts.map(async (post) => {
          const author = await storage.getUser(post.authorId);
          return {
            ...post,
            author: {
              id: author?.id,
              username: author?.username,
              displayName: author?.displayName,
              avatar: author?.avatar
            }
          };
        })
      );
      
      res.json(enrichedPosts);
    } catch (error) {
      res.status(500).json({ error: "Ошибка при получении постов пользователя" });
    }
  });

  // POST /api/posts/:id/like - поставить/убрать лайк
  app.post("/api/posts/:id/like", async (req: Request, res: Response) => {
    try {
      const { id: postId } = req.params;
      const validation = insertLikeSchema.safeParse({ ...req.body, postId });
      
      if (!validation.success) {
        return res.status(400).json({ 
          error: "Неверные данные лайка",
          details: validation.error.issues
        });
      }

      const { userId } = validation.data;
      
      // Проверяем существование пользователя
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "Пользователь не найден" });
      }
      
      // Проверяем существование поста
      const post = await storage.getPost(postId);
      if (!post) {
        return res.status(404).json({ error: "Пост не найден" });
      }
      
      const existingLike = await storage.getUserLike(userId, postId);
      
      if (existingLike) {
        // Убираем лайк
        await storage.deleteLike(userId, postId);
        res.json({ liked: false, message: "Лайк убран" });
      } else {
        // Ставим лайк
        await storage.createLike(validation.data);
        res.json({ liked: true, message: "Лайк поставлен" });
      }
    } catch (error) {
      res.status(500).json({ error: "Ошибка при работе с лайком" });
    }
  });

  // Comments API routes
  
  // GET /api/posts/:id/comments - получить комментарии к посту
  app.get("/api/posts/:id/comments", async (req: Request, res: Response) => {
    try {
      const { id: postId } = req.params;
      const comments = await storage.getCommentsByPost(postId);
      
      // Обогащаем комментарии данными об авторах
      const enrichedComments = await Promise.all(
        comments.map(async (comment) => {
          const author = await storage.getUser(comment.authorId);
          return {
            ...comment,
            author: {
              id: author?.id,
              username: author?.username,
              displayName: author?.displayName,
              avatar: author?.avatar
            }
          };
        })
      );
      
      res.json(enrichedComments);
    } catch (error) {
      res.status(500).json({ error: "Ошибка при получении комментариев" });
    }
  });

  // POST /api/posts/:id/comments - создать комментарий к посту
  app.post("/api/posts/:id/comments", async (req: Request, res: Response) => {
    try {
      const { id: postId } = req.params;
      const validation = insertCommentSchema.safeParse({ ...req.body, postId });
      
      if (!validation.success) {
        return res.status(400).json({ 
          error: "Неверные данные комментария",
          details: validation.error.issues
        });
      }

      // Проверяем существование автора комментария
      const author = await storage.getUser(validation.data.authorId);
      if (!author) {
        return res.status(404).json({ error: "Автор комментария не найден" });
      }
      
      // Проверяем существование поста
      const post = await storage.getPost(postId);
      if (!post) {
        return res.status(404).json({ error: "Пост не найден" });
      }
      
      // Проверяем разрешены ли комментарии к посту
      if (!post.commentsEnabled) {
        return res.status(403).json({ error: "Комментарии к этому посту отключены" });
      }

      const comment = await storage.createComment(validation.data);
      
      // Получаем автора комментария для ответа
      const enrichedComment = {
        ...comment,
        author: {
          id: author.id,
          username: author.username,
          displayName: author.displayName,
          avatar: author.avatar
        }
      };
      
      res.status(201).json(enrichedComment);
    } catch (error) {
      res.status(500).json({ error: "Ошибка при создании комментария" });
    }
  });

  // DELETE /api/comments/:id - удалить комментарий
  app.delete("/api/comments/:id", async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { userId } = req.body;
      
      // Проверяем наличие userId для авторизации
      if (!userId) {
        return res.status(401).json({ error: "Необходима аутентификация" });
      }
      
      // Проверяем существование комментария
      const existingComment = await storage.getComment(id);
      if (!existingComment) {
        return res.status(404).json({ error: "Комментарий не найден" });
      }
      
      // Проверяем права на удаление
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "Пользователь не найден" });
      }
      
      if (existingComment.authorId !== userId && user.role !== "admin") {
        return res.status(403).json({ error: "Недостаточно прав для удаления этого комментария" });
      }
      
      const success = await storage.deleteComment(id);
      
      if (!success) {
        return res.status(404).json({ error: "Комментарий не найден" });
      }
      
      res.json({ message: "Комментарий удален" });
    } catch (error) {
      res.status(500).json({ error: "Ошибка при удалении комментария" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
