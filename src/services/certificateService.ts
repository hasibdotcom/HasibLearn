/**
 * HasibLearn Certificate & Verification Engine
 * Authoritative Certificate Generation, Permanent Roll Binding & Public Verification
 */

import {
  Certificate,
  CertificateType,
  CertificateStatus,
  CertificateVerificationResult,
  UserProfile,
} from '../types';
import { safeApiFetch } from './apiConfig';

const CERT_STORAGE_KEY = 'hasiblearn_certificates_v1';

const SEED_CERTIFICATES: Certificate[] = [];

class CertificateService {
  private certificates: Certificate[] = [];
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.loadCertificates();
  }

  private loadCertificates() {
    try {
      if (typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem(CERT_STORAGE_KEY);
        if (stored) {
          this.certificates = JSON.parse(stored);
        } else {
          this.certificates = [...SEED_CERTIFICATES];
          this.saveCertificates();
        }
      } else {
        this.certificates = [...SEED_CERTIFICATES];
      }
    } catch {
      this.certificates = [...SEED_CERTIFICATES];
    }
  }

  private saveCertificates() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(CERT_STORAGE_KEY, JSON.stringify(this.certificates));
      }
    } catch {}
    this.notify();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach((cb) => {
      try {
        cb();
      } catch (err) {
        console.error('[CertificateService notify error]', err);
      }
    });
  }

  /**
   * Get all certificates (Admin access)
   */
  public getAllCertificates(): Certificate[] {
    return [...this.certificates];
  }

  /**
   * Get certificates for a specific student (by User ID or Roll Number)
   */
  public getStudentCertificates(userId: string, rollNumber?: string): Certificate[] {
    return this.certificates.filter(
      (c) =>
        (c.userId && c.userId === userId) ||
        (rollNumber && c.studentRollNumber === rollNumber)
    );
  }

  /**
   * Public verification by Certificate Number or Verification Code
   */
  public verifyCertificate(query: string): CertificateVerificationResult {
    const clean = (query || '').trim().toUpperCase();
    if (!clean) {
      return {
        isValid: false,
        error: 'অনুগ্রহ করে সার্টিফিকেট নম্বর বা ভেরিফিকেশন কোড লিখুন।',
        verificationTimestamp: new Date().toISOString(),
      };
    }

    const cert = this.certificates.find(
      (c) =>
        c.certificateNumber.toUpperCase() === clean ||
        c.verificationCode.toUpperCase() === clean ||
        c.id.toUpperCase() === clean
    );

    if (!cert) {
      return {
        isValid: false,
        error: 'প্রদত্ত নম্বরে কোনো ভেরিফাইড সার্টিফিকেট খুঁজে পাওয়া যায়নি। অনুগ্রহ করে সঠিক নম্বর দিন।',
        verificationTimestamp: new Date().toISOString(),
      };
    }

    if (cert.status === 'revoked') {
      return {
        isValid: false,
        certificate: cert,
        error: `এই সার্টিফিকেটটি কর্তৃপক্ষ কর্তৃক বাতিল (Revoked) করা হয়েছে। কারণ: ${cert.revokedReason || 'অজানা'}`,
        verificationTimestamp: new Date().toISOString(),
      };
    }

    return {
      isValid: true,
      certificate: cert,
      verificationTimestamp: new Date().toISOString(),
    };
  }

  /**
   * Issue a new certificate (Admin or Course Completion Engine)
   */
  public issueCertificate(params: {
    userId: string;
    studentName: string;
    studentRollNumber: string;
    type: CertificateType;
    titleBn: string;
    titleEn?: string;
    courseId?: string;
    courseTitleBn?: string;
    examId?: string;
    examTitleBn?: string;
    grade?: string;
    scorePercentage?: number;
    issuerNameBn?: string;
    adminId?: string;
  }): Certificate {
    const existingSeq = this.certificates.length + 10001;
    const certNum = `HLC-${new Date().getFullYear()}-${existingSeq}`;
    const code = Math.random().toString(36).substring(2, 10) + Math.random().toString(36).substring(2, 10);

    const newCert: Certificate = {
      id: `cert_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      certificateNumber: certNum,
      verificationCode: code,
      userId: params.userId,
      studentName: params.studentName,
      studentRollNumber: params.studentRollNumber || 'HL-UNASSIGNED',
      type: params.type,
      titleBn: params.titleBn,
      titleEn: params.titleEn || params.titleBn,
      courseId: params.courseId,
      courseTitleBn: params.courseTitleBn,
      examId: params.examId,
      examTitleBn: params.examTitleBn,
      grade: params.grade || 'A',
      scorePercentage: params.scorePercentage ?? 100,
      issueDate: new Date().toISOString(),
      status: 'valid',
      issuedByAdminId: params.adminId,
      issuerNameBn: params.issuerNameBn || 'হাসিব লার্ন একাডেমিক কাউন্সিল',
    };

    this.certificates.unshift(newCert);
    this.saveCertificates();
    return newCert;
  }

  /**
   * Revoke an existing certificate
   */
  public revokeCertificate(certId: string, reason: string): boolean {
    const idx = this.certificates.findIndex((c) => c.id === certId);
    if (idx === -1) return false;

    this.certificates[idx] = {
      ...this.certificates[idx],
      status: 'revoked',
      revokedReason: reason,
      revokedAt: new Date().toISOString(),
    };

    this.saveCertificates();
    return true;
  }

  /**
   * Re-validate / Reinstate a revoked certificate
   */
  public reinstateCertificate(certId: string): boolean {
    const idx = this.certificates.findIndex((c) => c.id === certId);
    if (idx === -1) return false;

    this.certificates[idx] = {
      ...this.certificates[idx],
      status: 'valid',
      revokedReason: undefined,
      revokedAt: undefined,
    };

    this.saveCertificates();
    return true;
  }
}

export const certificateService = new CertificateService();
