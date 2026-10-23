import { Calendar, Users, Wallet, MapPin, Edit3, Trash2 } from 'lucide-react';
import { EventSummary } from '../../../types/event';
import { formatCurrency, formatDate } from '../../../lib/formatters';
import { EVENT_TYPE_LABELS } from '../../../lib/demoData';
import { Badge } from '../../../components/ui/Badge';
import { Card, CardContent } from '../../../components/ui/Card';

export interface EventCardProps {
  event: EventSummary;
  onEdit?: (event: EventSummary) => void;
  onDelete?: (event: EventSummary) => void;
}

export function EventCard({ event, onEdit, onDelete }: EventCardProps) {
  const isUrgent = event.daysRemaining <= 30 && event.daysRemaining > 0;
  const isPassed = event.daysRemaining <= 0;

  return (
    <Card hoverable className="overflow-hidden group flex flex-col justify-between">
      <div>
        <div className="h-1.5 w-full bg-brand-600 group-hover:bg-brand-500 transition-colors" />
        <CardContent className="p-5">
          {/* Header: Type and Days Badge */}
          <div className="flex items-center justify-between gap-2 mb-3">
            <Badge variant="brand">
              {EVENT_TYPE_LABELS[event.eventType] || event.eventType}
            </Badge>
            <span
              className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                isPassed
                  ? 'bg-navy-100 text-navy-600'
                  : isUrgent
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-brand-50 text-brand-700'
              }`}
            >
              {isPassed
                ? 'Past Event'
                : `${event.daysRemaining} days remaining`}
            </span>
          </div>

          {/* Title */}
          <h4 className="text-base font-semibold text-navy-900 group-hover:text-brand-700 transition-colors line-clamp-1 mb-3">
            {event.title}
          </h4>

          {/* Details Grid */}
          <div className="grid grid-cols-2 gap-y-2.5 text-xs text-navy-600 border-t border-navy-100 pt-3">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-navy-400 shrink-0" />
              <span className="truncate">{formatDate(event.date)}</span>
            </div>

            <div className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-navy-400 shrink-0" />
              <span>{event.guestCount} guests</span>
            </div>

            <div className="flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-navy-400 shrink-0" />
              <span className="font-medium text-navy-800">
                {formatCurrency(event.budgetTotal)}
              </span>
            </div>

            {event.location && (
              <div className="flex items-center gap-1.5 truncate">
                <MapPin className="w-3.5 h-3.5 text-navy-400 shrink-0" />
                <span className="truncate">{event.location}</span>
              </div>
            )}
          </div>
        </CardContent>
      </div>

      {/* Action Footer if handlers provided */}
      {(onEdit || onDelete) && (
        <div className="px-5 py-2.5 bg-navy-50/50 border-t border-navy-100 flex items-center justify-end gap-2 text-xs">
          {onEdit && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(event);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-navy-600 hover:text-brand-600 hover:bg-white rounded transition-colors"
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
              className="inline-flex items-center gap-1 px-2.5 py-1 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded transition-colors"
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
