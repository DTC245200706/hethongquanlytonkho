import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

export default function Modal({ open, title, onClose, children, size = 'md' }: ModalProps) {
  if (!open) return null;

  const sizeClass = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg' }[size];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1c1b1f]/40">
      <div className={`bg-surface rounded-2xl shadow-m3-3 w-full ${sizeClass} max-h-[90vh] overflow-y-auto`}>
        <div className="flex items-center justify-between px-6 py-5 border-b border-outline-variant/50">
          <h2 className="m3-title-large text-on-surface">{title}</h2>
          <button onClick={onClose} className="rounded-full p-1.5 text-on-surface-variant hover:bg-surface-variant">
            <X size={18} />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}
