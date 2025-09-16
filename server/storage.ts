import { 
  type User, type InsertUser, type UpdateUser,
  type Post, type InsertPost, type UpdatePost,
  type Comment, type InsertComment,
  type Like, type InsertLike
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, user: UpdateUser): Promise<User | undefined>;
  
  // Posts
  getAllPosts(): Promise<Post[]>;
  getPost(id: string): Promise<Post | undefined>;
  getPostsByAuthor(authorId: string): Promise<Post[]>;
  createPost(post: InsertPost): Promise<Post>;
  updatePost(id: string, post: UpdatePost): Promise<Post | undefined>;
  deletePost(id: string): Promise<boolean>;
  
  // Comments
  getCommentsByPost(postId: string): Promise<Comment[]>;
  getComment(id: string): Promise<Comment | undefined>;
  createComment(comment: InsertComment): Promise<Comment>;
  deleteComment(id: string): Promise<boolean>;
  deleteCommentsByPost(postId: string): Promise<number>; // Returns count of deleted comments
  
  // Likes
  getLikesByPost(postId: string): Promise<Like[]>;
  getUserLike(userId: string, postId: string): Promise<Like | undefined>;
  createLike(like: InsertLike): Promise<Like>;
  deleteLike(userId: string, postId: string): Promise<boolean>;
  deleteLikesByPost(postId: string): Promise<number>; // Returns count of deleted likes
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private posts: Map<string, Post>;
  private comments: Map<string, Comment>;
  private likes: Map<string, Like>;

  constructor() {
    this.users = new Map();
    this.posts = new Map();
    this.comments = new Map();
    this.likes = new Map();
  }

  // Users methods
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
      role: "user",
      avatar: insertUser.avatar || null,
      displayName: insertUser.displayName || null
    };
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: string, updateUser: UpdateUser): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    
    const updatedUser = { ...user, ...updateUser };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  // Posts methods
  async getAllPosts(): Promise<Post[]> {
    return Array.from(this.posts.values())
      .filter(post => post.published)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getPost(id: string): Promise<Post | undefined> {
    return this.posts.get(id);
  }

  async getPostsByAuthor(authorId: string): Promise<Post[]> {
    return Array.from(this.posts.values())
      .filter(post => post.authorId === authorId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async createPost(insertPost: InsertPost): Promise<Post> {
    const id = randomUUID();
    const now = new Date();
    const post: Post = {
      id,
      title: insertPost.title,
      content: insertPost.content,
      excerpt: insertPost.excerpt || null,
      authorId: insertPost.authorId,
      tags: insertPost.tags || null,
      commentsEnabled: insertPost.commentsEnabled ?? true,
      published: insertPost.published ?? true,
      image: insertPost.image || null,
      createdAt: now,
      updatedAt: now,
      likesCount: "0"
    };
    this.posts.set(id, post);
    return post;
  }

  async updatePost(id: string, updatePost: UpdatePost): Promise<Post | undefined> {
    const post = this.posts.get(id);
    if (!post) return undefined;
    
    const updatedPost = { 
      ...post, 
      ...updatePost, 
      updatedAt: new Date()
    };
    this.posts.set(id, updatedPost);
    return updatedPost;
  }

  async deletePost(id: string): Promise<boolean> {
    // First delete all related comments and likes (cascade delete)
    await this.deleteCommentsByPost(id);
    await this.deleteLikesByPost(id);
    
    // Then delete the post itself
    return this.posts.delete(id);
  }

  // Comments methods
  async getCommentsByPost(postId: string): Promise<Comment[]> {
    return Array.from(this.comments.values())
      .filter(comment => comment.postId === postId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }

  async getComment(id: string): Promise<Comment | undefined> {
    return this.comments.get(id);
  }

  async createComment(insertComment: InsertComment): Promise<Comment> {
    const id = randomUUID();
    const comment: Comment = {
      id,
      ...insertComment,
      createdAt: new Date()
    };
    this.comments.set(id, comment);
    return comment;
  }

  async deleteComment(id: string): Promise<boolean> {
    return this.comments.delete(id);
  }

  async deleteCommentsByPost(postId: string): Promise<number> {
    const commentsToDelete = Array.from(this.comments.values())
      .filter(comment => comment.postId === postId);
    
    let deletedCount = 0;
    for (const comment of commentsToDelete) {
      if (this.comments.delete(comment.id)) {
        deletedCount++;
      }
    }
    
    return deletedCount;
  }

  // Likes methods
  async getLikesByPost(postId: string): Promise<Like[]> {
    return Array.from(this.likes.values())
      .filter(like => like.postId === postId);
  }

  async getUserLike(userId: string, postId: string): Promise<Like | undefined> {
    return Array.from(this.likes.values())
      .find(like => like.userId === userId && like.postId === postId);
  }

  async createLike(insertLike: InsertLike): Promise<Like> {
    const id = randomUUID();
    const like: Like = {
      id,
      ...insertLike,
      createdAt: new Date()
    };
    this.likes.set(id, like);
    
    // Update post likes count
    const post = this.posts.get(insertLike.postId);
    if (post) {
      const currentCount = parseInt(post.likesCount);
      post.likesCount = (currentCount + 1).toString();
      this.posts.set(insertLike.postId, post);
    }
    
    return like;
  }

  async deleteLike(userId: string, postId: string): Promise<boolean> {
    const like = Array.from(this.likes.values())
      .find(like => like.userId === userId && like.postId === postId);
    
    if (!like) return false;
    
    const deleted = this.likes.delete(like.id);
    
    // Update post likes count
    if (deleted) {
      const post = this.posts.get(postId);
      if (post) {
        const currentCount = parseInt(post.likesCount);
        post.likesCount = Math.max(0, currentCount - 1).toString();
        this.posts.set(postId, post);
      }
    }
    
    return deleted;
  }

  async deleteLikesByPost(postId: string): Promise<number> {
    const likesToDelete = Array.from(this.likes.values())
      .filter(like => like.postId === postId);
    
    let deletedCount = 0;
    for (const like of likesToDelete) {
      if (this.likes.delete(like.id)) {
        deletedCount++;
      }
    }
    
    // Reset post likes count to 0
    const post = this.posts.get(postId);
    if (post && deletedCount > 0) {
      post.likesCount = "0";
      this.posts.set(postId, post);
    }
    
    return deletedCount;
  }
}

export const storage = new MemStorage();
