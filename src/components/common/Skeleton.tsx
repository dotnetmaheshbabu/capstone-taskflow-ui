interface SkeletonProps {
  width?: string;
  height?: string;
  borderRadius?: string;
  className?: string;
}

export function Skeleton({ width = '100%', height = '16px', borderRadius = '6px', className = '' }: SkeletonProps) {
  return (
    <div
      className={`skeleton ${className}`}
      style={{ width, height, borderRadius }}
    />
  );
}

export function ProjectCardSkeleton() {
  return (
    <div className="project-card">
      <div className="project-card-header">
        <Skeleton width="60%" height="20px" />
        <Skeleton width="60px" height="22px" borderRadius="9999px" />
      </div>
      <Skeleton height="14px" />
      <Skeleton width="80%" height="14px" />
      <div className="project-meta">
        <Skeleton width="40%" height="13px" />
        <Skeleton width="30%" height="13px" />
      </div>
      <Skeleton height="6px" borderRadius="9999px" />
      <div className="project-actions" style={{ gap: 8 }}>
        <Skeleton width="90px" height="32px" />
        <Skeleton width="60px" height="32px" />
      </div>
    </div>
  );
}

export function TaskRowSkeleton() {
  return (
    <div className="task-item card" style={{ gap: 12 }}>
      <div className="task-item-header">
        <Skeleton width="50%" height="18px" />
        <Skeleton width="80px" height="22px" borderRadius="9999px" />
      </div>
      <Skeleton width="70%" height="14px" />
      <div className="task-meta">
        <Skeleton width="120px" height="13px" />
        <Skeleton width="100px" height="13px" />
      </div>
    </div>
  );
}

export function KanbanCardSkeleton() {
  return (
    <div className="kanban-card" style={{ gap: 8 }}>
      <Skeleton height="16px" width="80%" />
      <Skeleton height="13px" width="60%" />
      <Skeleton height="13px" width="40%" />
    </div>
  );
}

export function TableRowSkeleton({ cols }: { cols: number }) {
  return (
    <tr>
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i}><Skeleton height="16px" width={i === 0 ? '80%' : '60%'} /></td>
      ))}
    </tr>
  );
}
