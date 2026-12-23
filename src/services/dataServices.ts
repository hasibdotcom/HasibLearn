import { NoteItem, LeaderboardUser, NotificationItem } from '../types';
import { notesData, leaderboardData, notificationsData } from '../data/mockData';
import { showSystemNotification } from './systemNotificationService';

// --- Note Service ---
export interface INoteService {
  getAllNotes(): Promise<NoteItem[]>;
  getNotesBySubject(subjectId: string): Promise<NoteItem[]>;
  getNoteById(id: string): Promise<NoteItem | undefined>;
  toggleBookmark(noteId: string): Promise<boolean>;
}

class NoteService implements INoteService {
  private notes: NoteItem[] = [...notesData];

  async getAllNotes(): Promise<NoteItem[]> {
    return this.notes;
  }

  async getNotesBySubject(subjectId: string): Promise<NoteItem[]> {
    return this.notes.filter((n) => n.subjectId === subjectId);
  }

  async getNoteById(id: string): Promise<NoteItem | undefined> {
    return this.notes.find((n) => n.id === id);
  }

  async toggleBookmark(noteId: string): Promise<boolean> {
    const note = this.notes.find((n) => n.id === noteId);
    if (note) {
      note.isBookmarked = !note.isBookmarked;
      return note.isBookmarked;
    }
    return false;
  }
}
export const noteService = new NoteService();

// --- Leaderboard Service ---
export interface ILeaderboardService {
  getLeaderboard(period: 'weekly' | 'all_time' | 'subject'): Promise<LeaderboardUser[]>;
  getCurrentUserRank(): Promise<{ rank: number; points: number; totalUsers: number }>;
}

class LeaderboardService implements ILeaderboardService {
  async getLeaderboard(_period: 'weekly' | 'all_time' | 'subject'): Promise<LeaderboardUser[]> {
    return leaderboardData;
  }

  async getCurrentUserRank() {
    return {
      rank: 0,
      points: 0,
      totalUsers: 0,
    };
  }
}
export const leaderboardService = new LeaderboardService();

// --- Notification Service ---
export interface INotificationService {
  getNotifications(): Promise<NotificationItem[]>;
  markAsRead(id: string): Promise<void>;
  markAllAsRead(): Promise<void>;
  broadcastNotification(notif: { titleBn: string; messageBn: string; type: any }): Promise<void>;
}

class NotificationService implements INotificationService {
  private list: NotificationItem[] = [...notificationsData];

  async getNotifications(): Promise<NotificationItem[]> {
    return this.list;
  }

  async markAsRead(id: string): Promise<void> {
    const item = this.list.find((n) => n.id === id);
    if (item) item.read = true;
  }

  async markAllAsRead(): Promise<void> {
    this.list.forEach((n) => (n.read = true));
  }

  async broadcastNotification(notif: { titleBn: string; messageBn: string; type: any }): Promise<void> {
    const newItem: NotificationItem = {
      id: `notif_${Date.now()}`,
      titleBn: notif.titleBn,
      messageBn: notif.messageBn,
      type: notif.type || 'system',
      timeAgoBn: 'এখনই',
      read: false,
    };
    this.list.unshift(newItem);
    void showSystemNotification({
      title: newItem.titleBn,
      body: newItem.messageBn,
      tag: `hasiblearn-broadcast-${newItem.id}`,
      dedupeKey: `broadcast_${newItem.id}`,
      targetScreen: 'notifications',
    });
  }
}
export const notificationService = new NotificationService();
