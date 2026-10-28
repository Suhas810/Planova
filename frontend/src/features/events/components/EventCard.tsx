import { Calendar, Users, Wallet, MapPin, Edit3, Trash2 } from 'lucide-react';
import { EventSummary } from '../../../types/event';
import { formatCurrency, formatDate } from '../../../lib/formatters';
import { EVENT_TYPE_LABELS } from '../../../lib/demoData';
import { Badge } from '../../../components/ui/Badge';
import { Card, CardContent } from '../../../components/ui/Card';

export interface EventCardProps {
  event: EventSummary;
  onClick?: (event: EventSummary) => void;
  onEdit?: (event: EventSummary) => void;
  onDelete?: (event: EventSummary) => void;
}

export function EventCard({ event, onClick, onEdit, onDelete }: EventCardProps) {
  const isUrgent = event.daysRemaining <= 30 && event.daysRemaining > 0;
  const isPassed = event.daysRemaining <= 0;

  return (
    <Card
      hoverable
      onClick={() => onClick?.(event)}
      className="overflow-hidden group flex flex-col justify-between cursor-pointer"
    >
      <div>
        <div className="h-1.5 w-full bg-brand-600 dark:bg-[#7FA88A] group-hover:bg-brand-500 transition-colors" />
        <CardContent className="p-5">
          {/* Header: Type and Days Badge */}
          <div className="flex items-center justify-between gap-2 mb-3">
            <Badge variant="brand">
              {EVENT_TYPE_LABELS[event.eventType] || event.eventType}
            </Badge>
            <span
              className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                isPassed
                  ? 'bg-navy-100 dark:bg-[#202821] text-navy-700 dark:text-[#828E83] border border-transparent dark:border-[#303A32]'
                  : isUrgent
                  ? 'bg-amber-100 dark:bg-[#332A1D] text-amber-800 dark:text-[#D6B887] border border-transparent dark:border-[#D6B887]/30'
                  : 'bg-brand-50 dark:bg-[#24392B] text-brand-700 dark:text-[#7FA88A] border border-transparent dark:border-[#7FA88A]/30'
              }`}
            >
              {isPassed
                ? 'Past Event'
                : `${event.daysRemaining} days remaining`}
            </span>
          </div>

          {/* Title */}
          <h4 className="text-base font-semibold text-navy-950 dark:text-[#F2F4EF] group-hover:text-brand-700 dark:group-hover:text-[#7FA88A] transition-colors line-clamp-1 mb-3 font-serif">
            {event.title}
          </h4>

          {/* Details Grid */}
          <div className="grid grid-cols-2 gap-y-2.5 text-xs text-navy-700 dark:text-[#A7B2A8] border-t border-surface-border pt-3">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-navy-500 dark:text-[#828E83] shrink-0" />
              <span className="truncate">{formatDate(event.date)}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-navy-500 dark:text-[#828E83] shrink-0" />
              <span>{event.guestCount} guests</span>
            </div>

            <div className="flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-navy-500 dark:text-[#828E83] shrink-0" />
              <span className="font-semibold text-navy-950 dark:text-[#F2F4EF]">
                {formatCurrency(event.budgetTotal)}
              </span>
            </div>

            {event.location && (
              <div className="flex items-center gap-1.5 truncate">
                <MapPin className="w-3.5 h-3.5 text-navy-500 dark:text-navy-400 shrink-0" />
                <span className="truncate">{event.location}</span>
              </div>
            )}
          </div>
        </CardContent>
      </div>

      {/* Action Footer if handlers provided */}
      {(onEdit || onDelete) && (
        <div className="px-5 py-2.5 bg-surface-subtle/50 border-t border-surface-border flex items-center justify-end gap-2 text-xs">
          {onEdit && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(event);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-navy-600 dark:text-[#A7B2A8] hover:text-brand-700 dark:hover:text-[#7FA88A] hover:bg-surface-card rounded transition-colors"
              title="Edit Event"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit</span>
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(event);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-rose-600 dark:text-rose-400 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded transition-colors"
              title="Delete Event"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          )}
        </div>
      )}
    </Card>
  );
}
