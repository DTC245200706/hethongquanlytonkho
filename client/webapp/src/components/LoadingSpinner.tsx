export default function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center py-16 gap-3">
      <div className="animate-spin rounded-full h-10 w-10 border-[3px] border-outline-variant border-t-primary" />
      <span className="m3-body-medium text-on-surface-variant">Đang tải...</span>
    </div>
  );
}
