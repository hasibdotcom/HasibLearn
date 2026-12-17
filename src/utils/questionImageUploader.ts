import { safeApiFetch } from '../services/apiConfig';

export async function uploadQuestionImageFile(file: File): Promise<string> {
  if (!file) throw new Error('কোনো ছবি নির্বাচন করা হয়নি।');
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('ছবির আকার সর্বোচ্চ ১০ মেগাবাইট হতে পারে।');
  }

  const fileData = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ছবিটি পড়তে ব্যর্থ হয়েছে।'));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(file);
  });

  const payload = JSON.stringify({
    fileName: file.name,
    fileData,
    fileType: 'image',
  });

  let res = await safeApiFetch('/api/question-bank/upload-image', {
    method: 'POST',
    body: payload,
  });

  if (!res?.ok && res?.status === 404) {
    res = await safeApiFetch('/api/admin/universal-formats/upload', {
      method: 'POST',
      body: payload,
    });
  }

  if (res?.ok && res.data?.url) {
    return res.data.url;
  }

  throw new Error(res?.data?.error || 'ছবি আপলোড করতে ব্যর্থ হয়েছে।');
}
