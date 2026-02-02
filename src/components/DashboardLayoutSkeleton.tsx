export function DashboardLayoutSkeleton() {
  return (
    <div className="flex h-screen animate-pulse">
      <div className="w-64 bg-gray-200 dark:bg-gray-800" />
      <div className="flex-1 p-8">
        <div className="h-8 bg-gray-200 dark:bg-gray-800 rounded w-1/4 mb-8" />
        <div className="space-y-4">
          <div className="h-32 bg-gray-200 dark:bg-gray-800 rounded" />
          <div className="h-32 bg-gray-200 dark:bg-gray-800 rounded" />
          <div className="h-32 bg-gray-200 dark:bg-gray-800 rounded" />
        </div>
      </div>
    </div>
  );
}
