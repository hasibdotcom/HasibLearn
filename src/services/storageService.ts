/**
 * HasibLearn Cloud Storage Architecture Service
 * 
 * Provides unified helper functions for:
 * - PDF Lecture Notes storage & download links
 * - Course Thumbnails & Teacher Profile Photos
 * - Formula Cheat Sheets, Image Diagrams, Slide Decks
 */

export interface StorageUploadResult {
  url: string;
  storagePath: string;
  fileName: string;
  fileSize: string;
  contentType: string;
  uploadedAt: string;
}

class StorageService {
  /**
   * Generates standard Firebase Storage path for user avatars
   * /users/{userId}/avatar/{fileName}
   */
  getUserAvatarPath(userId: string, fileName: string): string {
    const cleanFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    return `users/${userId}/avatar/${cleanFileName}`;
  }

  /**
   * Generates standard Firebase Storage path for teacher files
   * /teachers/{teacherId}/{fileName}
   */
  getTeacherFilePath(teacherId: string, fileName: string): string {
    const cleanFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    return `teachers/${teacherId}/${cleanFileName}`;
  }

  /**
   * Generates standard Firebase Storage path for question attachments
   * /questions/{questionId}/{fileName}
   */
  getQuestionAttachmentPath(questionId: string, fileName: string): string {
    const cleanFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    return `questions/${questionId}/${cleanFileName}`;
  }

  /**
   * Generates standard Firebase Storage path for course public assets (thumbnails, flyers)
   * /courses/{courseId}/public/{fileName}
   */
  getCoursePublicPath(courseId: string, fileName: string): string {
    const cleanFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    return `courses/${courseId}/public/${cleanFileName}`;
  }

  /**
   * Generates standard Firebase Storage path for course materials
   * /courses/{courseId}/materials/{fileName}
   */
  getCourseMaterialPath(courseId: string, fileName: string): string {
    const cleanFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    return `courses/${courseId}/materials/${cleanFileName}`;
  }

  /**
   * Generates standard Firebase Storage path for class materials
   * /courses/{courseId}/classes/{classId}/materials/{fileName}
   */
  getClassMaterialPath(courseId: string, classId: string, fileName: string): string {
    const cleanFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    return `courses/${courseId}/classes/${classId}/materials/${cleanFileName}`;
  }

  /**
   * Generates standard Firebase Storage path for exam submissions / subjective scripts
   * /submissions/{userId}/{examId}/{fileName}
   */
  getSubmissionFilePath(userId: string, examId: string, fileName: string): string {
    const cleanFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
    return `submissions/${userId}/${examId}/${cleanFileName}`;
  }

  /**
   * Legacy alias for class material storage path
   */
  getMaterialStoragePath(courseId: string, classId: string, fileName: string): string {
    return this.getClassMaterialPath(courseId, classId, fileName);
  }

  /**
   * Legacy alias for course thumbnail path
   */
  getCourseThumbnailPath(courseId: string, fileName: string): string {
    return this.getCoursePublicPath(courseId, fileName);
  }

  /**
   * Legacy alias for teacher avatar path
   */
  getTeacherAvatarPath(teacherId: string, fileName: string): string {
    return this.getTeacherFilePath(teacherId, fileName);
  }

  /**
   * Format bytes to human-readable string
   */
  formatBytes(bytes: number, decimals: number = 1): string {
    if (bytes === 0) return '০ KB';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    const val = parseFloat((bytes / Math.pow(k, i)).toFixed(dm));
    return `${val} ${sizes[i]}`;
  }

  /**
   * Simulated secure file upload (with Firebase Storage integration interface)
   */
  async uploadFile(file: File, path: string): Promise<StorageUploadResult> {
    // In production, uses Firebase Storage: uploadBytesResumable & getDownloadURL
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          url: URL.createObjectURL(file),
          storagePath: path,
          fileName: file.name,
          fileSize: this.formatBytes(file.size),
          contentType: file.type || 'application/pdf',
          uploadedAt: new Date().toISOString(),
        });
      }, 600);
    });
  }

  /**
   * Triggers a safe browser download for PDF / Lecture Notes
   */
  downloadMaterial(url: string, fileName: string): void {
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

export const storageService = new StorageService();
