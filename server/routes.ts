import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertPostSchema, insertCommentSchema } from "@shared/schema";

// Simple demo authentication middleware
const requireAuth = (req: any, res: any, next: any) => {
  const authHeader = req.headers['x-demo-user-id'];
  if (!authHeader) {
    return res.status(401).json({ message: 'Требуется авторизация' });
  }
  req.userId = authHeader;
  next();
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Posts API
  app.get('/api/posts', async (req, res) => {
    try {
      const posts = await storage.getAllPosts();
      res.json(posts);
    } catch (error) {
      res.status(500).json({ message: 'Ошибка получения постов' });
    }
  });

  app.get('/api/posts/:id', requireAuth, async (req, res) => {
    try {
      const post = await storage.getPost(req.params.id);
      if (!post) {
        return res.status(404).json({ message: 'Пост не найден' });
      }
      res.json(post);
    } catch (error) {
      res.status(500).json({ message: 'Ошибка получения поста' });
    }
  });

  app.post('/api/posts', async (req, res) => {
    try {
      const postData = insertPostSchema.parse(req.body);
      const post = await storage.createPost(postData);
      res.status(201).json(post);
    } catch (error) {
      res.status(400).json({ message: 'Ошибка создания поста' });
    }
  });

  // Comments API
  app.get('/api/posts/:postId/comments', requireAuth, async (req, res) => {
    try {
      const comments = await storage.getCommentsByPost(req.params.postId);
      res.json(comments);
    } catch (error) {
      res.status(500).json({ message: 'Ошибка получения комментариев' });
    }
  });

  app.post('/api/posts/:postId/comments', requireAuth, async (req: any, res) => {
    try {
      const commentData = insertCommentSchema.parse({
        content: req.body.content,
        postId: req.params.postId,
        authorId: req.userId // Use authenticated user ID
      });
      const comment = await storage.createComment(commentData);
      res.status(201).json(comment);
    } catch (error) {
      res.status(400).json({ message: 'Ошибка создания комментария' });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
