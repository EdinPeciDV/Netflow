import './Pagination.css';

interface PaginationProps {
  page: number;
  hasNext: boolean;
  onPageChange: (page: number) => void;
  itemCount?: number;
}

export default function Pagination({ page, hasNext, onPageChange, itemCount }: PaginationProps) {
  return (
    <div className="pagination">
      <button
        className="btn-secondary"
        disabled={page === 0}
        onClick={() => onPageChange(page - 1)}
      >
        &larr; Prev
      </button>
      <span className="pagination-info">
        Page {page + 1}
        {itemCount !== undefined && (
          <span className="pagination-count"> &middot; {itemCount} item{itemCount !== 1 ? 's' : ''}</span>
        )}
      </span>
      <button
        className="btn-secondary"
        disabled={!hasNext}
        onClick={() => onPageChange(page + 1)}
      >
        Next &rarr;
      </button>
    </div>
  );
}
