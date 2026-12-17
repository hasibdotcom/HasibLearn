import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Search,
  CheckCircle,
  XCircle,
  RotateCcw,
  Clock,
  DollarSign,
  TrendingUp,
  Tag,
  Eye,
  Filter,
} from 'lucide-react';
import { CourseOrder, PaymentGatewayStatus, UserProfile } from '../../types';
import { commerceOrderService } from '../../services/commerceOrderService';
import { AutoPositionSelect } from '../common/AutoPositionSelect';
import { UniversalModal } from '../common/UniversalModal';

interface AdminOrdersTabProps {
  currentUser: UserProfile | null;
}

export const AdminOrdersTab: React.FC<AdminOrdersTabProps> = ({ currentUser }) => {
  const [orders, setOrders] = useState<CourseOrder[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedOrder, setSelectedOrder] = useState<CourseOrder | null>(null);
  const [reasonModal, setReasonModal] = useState<{
    orderId: string;
    action: 'reject' | 'refund';
    title: string;
    placeholder: string;
  } | null>(null);
  const [reasonText, setReasonText] = useState('');

  const loadOrders = () => {
    setOrders(commerceOrderService.getAllOrders());
  };

  useEffect(() => {
    loadOrders();
    const unsub = commerceOrderService.subscribe(loadOrders);
    return unsub;
  }, []);

  const totalRevenue = orders
    .filter((o) => o.paymentStatus === 'successful')
    .reduce((sum, o) => sum + (o.finalAmount || 0), 0);

  const pendingCount = orders.filter((o) => o.paymentStatus === 'pending').length;

  const handleApprove = (orderId: string) => {
    commerceOrderService.approveOrder(
      orderId,
      currentUser?.id || 'admin_hl',
      'অ্যাডমিন কর্তৃক পেমেন্ট যাচাই করে অনুমোদন করা হয়েছে।'
    );
  };

  const handleReject = (orderId: string) => {
    setReasonText('');
    setReasonModal({
      orderId,
      action: 'reject',
      title: 'অর্ডার বাতিলের কারণ লিখুন',
      placeholder: 'পেমেন্ট যাচাইয়ে অসংগতির কারণ উল্লেখ করুন...',
    });
  };

  const handleRefund = (orderId: string) => {
    setReasonText('');
    setReasonModal({
      orderId,
      action: 'refund',
      title: 'রিফান্ডের কারণ লিখুন',
      placeholder: 'রিফান্ড প্রদানের কারণ লিখুন...',
    });
  };

  const handleSubmitReasonModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reasonModal || !reasonText.trim()) return;
    if (reasonModal.action === 'reject') {
      commerceOrderService.rejectOrder(reasonModal.orderId, currentUser?.id || 'admin_hl', reasonText.trim());
    } else {
      commerceOrderService.refundOrder(reasonModal.orderId, currentUser?.id || 'admin_hl', reasonText.trim());
    }
    setReasonModal(null);
    setReasonText('');
  };

  const filteredOrders = orders.filter((o) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      o.orderNumber.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.studentRollNumber.toLowerCase().includes(q) ||
      o.courseTitleBn.toLowerCase().includes(q) ||
      (o.transactionId && o.transactionId.toLowerCase().includes(q));

    const matchesStatus = statusFilter === 'all' || o.paymentStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Revenue & Order Stats Header */}
      <div className="bg-gradient-to-r from-emerald-600 via-teal-700 to-emerald-800 rounded-3xl p-6 text-white shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="p-2 bg-white/10 rounded-xl backdrop-blur-md">
                <CreditCard className="w-5 h-5 text-emerald-200" />
              </span>
              <h2 className="text-xl font-black font-bangla">অর্ডার ও পেমেন্ট (Commerce) ব্যবস্থাপনা</h2>
            </div>
            <p className="text-xs text-emerald-100/90 font-medium max-w-xl">
              কোর্স ক্রয়, অটোমেটেড গেটওয়ে ট্রানজেকশন এবং শিক্ষার্থীদের ম্যানুয়াল বিকাশ/নগদ পেমেন্ট ভেরিফিকেশন পর্যবেক্ষণ ও অনুমোদন করুন।
            </p>
          </div>
        </div>

        {/* Financial Overview Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-xs">
            <span className="text-[10px] text-emerald-200 font-bold">মোট নিশ্চিত রাজস্ব (Revenue)</span>
            <div className="text-xl font-black font-mono">৳{totalRevenue.toLocaleString()}</div>
          </div>
          <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-xs">
            <span className="text-[10px] text-emerald-200 font-bold">মোট অর্ডার সংখ্যা</span>
            <div className="text-xl font-black">{orders.length}</div>
          </div>
          <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-xs">
            <span className="text-[10px] text-amber-300 font-bold">অপেক্ষমান ম্যানুয়াল অর্ডার</span>
            <div className="text-xl font-black text-amber-200">{pendingCount}</div>
          </div>
          <div className="p-3 bg-white/10 rounded-2xl backdrop-blur-xs">
            <span className="text-[10px] text-emerald-200 font-bold">সফল ডেলিভারি ও এনরোল</span>
            <div className="text-xl font-black">
              {orders.filter((o) => o.paymentStatus === 'successful').length}
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="অর্ডার নম্বর, ট্রানজেকশন আইডি, শিক্ষার্থীর নাম বা রোল দিয়ে খুঁজুন..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:border-emerald-500 font-bangla"
          />
        </div>

        <div className="sm:w-52 shrink-0">
          <AutoPositionSelect
            value={statusFilter}
            onChange={(val) => setStatusFilter(val)}
            options={[
              { value: 'all', label: 'সকল অর্ডার' },
              { value: 'pending', label: 'অপেক্ষমান (Pending)' },
              { value: 'successful', label: 'সফল (Successful)' },
              { value: 'failed', label: 'ব্যর্থ / বাতিল' },
              { value: 'refunded', label: 'রিফান্ডকৃত' },
            ]}
            className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:border-emerald-500"
            ariaLabel="অর্ডার স্ট্যাটাস ফিল্টার"
          />
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-bold">
                <th className="p-3.5 pl-5">অর্ডার নম্বর ও তারিখ</th>
                <th className="p-3.5">শিক্ষার্থী ও রোল</th>
                <th className="p-3.5">কোর্সের নাম</th>
                <th className="p-3.5">পদ্ধতি ও Txn ID</th>
                <th className="p-3.5">মূল্য</th>
                <th className="p-3.5">স্ট্যাটাস</th>
                <th className="p-3.5 pr-5 text-right">কার্যক্রম</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400 font-medium">
                    কোনো অর্ডার পাওয়া যায়নি।
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-3.5 pl-5">
                      <div className="font-mono font-bold text-slate-900">{order.orderNumber}</div>
                      <div className="text-[10px] text-slate-400">
                        {new Date(order.createdAt).toLocaleDateString('bn-BD', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </td>
                    <td className="p-3.5">
                      <div className="font-bold text-slate-800">{order.customerName}</div>
                      <div className="font-mono text-[11px] font-black text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md inline-block mt-0.5">
                        {order.studentRollNumber}
                      </div>
                    </td>
                    <td className="p-3.5 max-w-xs truncate font-bold text-slate-700">
                      {order.courseTitleBn}
                    </td>
                    <td className="p-3.5">
                      <div className="font-bold text-slate-800 uppercase">{order.paymentProvider}</div>
                      <div className="font-mono text-[10px] text-slate-500 truncate max-w-[120px]">
                        {order.transactionId || 'N/A'}
                      </div>
                      {order.manualSenderNumber && (
                        <div className="text-[10px] text-slate-400 font-mono">
                          প্রেরক: {order.manualSenderNumber}
                        </div>
                      )}
                    </td>
                    <td className="p-3.5">
                      <div className="font-mono font-black text-slate-900">৳{order.finalAmount}</div>
                      {order.discountAmount > 0 && (
                        <div className="text-[10px] text-emerald-600 font-bold">
                          -৳{order.discountAmount}
                        </div>
                      )}
                    </td>
                    <td className="p-3.5">
                      {order.paymentStatus === 'successful' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle className="w-3 h-3 text-emerald-600" />
                          <span>সফল</span>
                        </span>
                      )}
                      {order.paymentStatus === 'pending' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200">
                          <Clock className="w-3 h-3 text-amber-600" />
                          <span>অপেক্ষমান</span>
                        </span>
                      )}
                      {order.paymentStatus === 'failed' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-rose-50 text-rose-700 border border-rose-200">
                          <XCircle className="w-3 h-3 text-rose-600" />
                          <span>বাতিল</span>
                        </span>
                      )}
                      {order.paymentStatus === 'refunded' && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-purple-50 text-purple-700 border border-purple-200">
                          <RotateCcw className="w-3 h-3 text-purple-600" />
                          <span>রিফান্ড</span>
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 pr-5 text-right space-x-1">
                      {order.paymentStatus === 'pending' && (
                        <>
                          <button
                            onClick={() => handleApprove(order.id)}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px] shadow-xs cursor-pointer"
                          >
                            অনুমোদন
                          </button>
                          <button
                            onClick={() => handleReject(order.id)}
                            className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg font-bold text-[11px] cursor-pointer"
                          >
                            বাতিল
                          </button>
                        </>
                      )}

                      {order.paymentStatus === 'successful' && (
                        <button
                          onClick={() => handleRefund(order.id)}
                          className="px-2 py-1 hover:bg-slate-100 text-slate-500 rounded-lg text-[10px] font-bold cursor-pointer"
                        >
                          রিফান্ড
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      <UniversalModal
        isOpen={Boolean(reasonModal)}
        onClose={() => setReasonModal(null)}
        title={reasonModal?.title || 'কারণ উল্লেখ করুন'}
        themeColor="rose"
        maxWidth="sm"
      >
        <form onSubmit={handleSubmitReasonModal} className="space-y-4">
          <textarea
            value={reasonText}
            onChange={(e) => setReasonText(e.target.value)}
            placeholder={reasonModal?.placeholder || ''}
            rows={3}
            required
            className="w-full p-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setReasonModal(null)}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={!reasonText.trim()}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
            >
              নিশ্চিত করুন
            </button>
          </div>
        </form>
      </UniversalModal>
    </div>
  );
};
