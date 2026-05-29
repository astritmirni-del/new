import React, { useState, useEffect } from "react";
import { Bell, X, CheckCircle2, AlertCircle, Info, MessageSquare, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

interface Notification {
  id: string;
  type: "success" | "alert" | "info" | "message";
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  action?: {
    label: string;
    href?: string;
    onClick?: () => void;
  };
}

interface NotificationCenterProps {
  notifications?: Notification[];
  onDismiss?: (id: string) => void;
  onMarkAsRead?: (id: string) => void;
  className?: string;
}

const notificationConfig = {
  success: {
    icon: CheckCircle2,
    bgColor: "bg-green-50",
    borderColor: "border-green-200",
    textColor: "text-green-900",
    iconColor: "text-green-600",
  },
  alert: {
    icon: AlertCircle,
    bgColor: "bg-amber-50",
    borderColor: "border-amber-200",
    textColor: "text-amber-900",
    iconColor: "text-amber-600",
  },
  info: {
    icon: Info,
    bgColor: "bg-blue-50",
    borderColor: "border-blue-200",
    textColor: "text-blue-900",
    iconColor: "text-blue-600",
  },
  message: {
    icon: MessageSquare,
    bgColor: "bg-purple-50",
    borderColor: "border-purple-200",
    textColor: "text-purple-900",
    iconColor: "text-purple-600",
  },
};

function formatTime(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "Sapo";
  if (minutes < 60) return `${minutes}m më parë`;
  if (hours < 24) return `${hours}h më parë`;
  if (days < 7) return `${days}d më parë`;

  return date.toLocaleDateString("sq-AL");
}

function NotificationItem({
  notification,
  onDismiss,
  onMarkAsRead,
}: {
  notification: Notification;
  onDismiss: (id: string) => void;
  onMarkAsRead: (id: string) => void;
}) {
  const config = notificationConfig[notification.type];
  const IconComponent = config.icon;

  return (
    <div
      className={cn(
        "p-4 rounded-xl border transition-all",
        config.bgColor,
        config.borderColor,
        !notification.read && "ring-1 ring-offset-0 ring-current/20"
      )}
      onClick={() => !notification.read && onMarkAsRead(notification.id)}
    >
      <div className="flex items-start gap-3">
        <IconComponent className={cn("w-5 h-5 shrink-0 mt-0.5", config.iconColor)} />
        <div className="flex-1 min-w-0">
          <p className={cn("font-semibold text-sm", config.textColor)}>
            {notification.title}
          </p>
          <p className={cn("text-xs mt-1 opacity-90", config.textColor)}>
            {notification.message}
          </p>
          <div className="flex items-center justify-between mt-2 gap-2">
            <p className={cn("text-xs opacity-75 flex items-center gap-1", config.textColor)}>
              <Clock className="w-3 h-3" />
              {formatTime(notification.timestamp)}
            </p>
            {notification.action && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  notification.action?.onClick?.();
                }}
                className={cn(
                  "text-xs font-semibold px-2 py-1 rounded hover:opacity-75 transition",
                  config.textColor
                )}
              >
                {notification.action.label}
              </button>
            )}
          </div>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDismiss(notification.id);
          }}
          className={cn(
            "p-1 rounded hover:bg-current/10 transition shrink-0",
            config.textColor
          )}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export function NotificationCenter({
  notifications = [],
  onDismiss = () => {},
  onMarkAsRead = () => {},
  className,
}: NotificationCenterProps) {
  const unreadCount = notifications.filter((n) => !n.read).length;
  const [isOpen, setIsOpen] = useState(false);

  if (notifications.length === 0) {
    return (
      <div
        className={cn(
          "relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-secondary/50 text-muted-foreground cursor-default",
          className
        )}
        title="Nuk ka njoftime"
      >
        <Bell className="w-5 h-5" />
      </div>
    );
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button
          className={cn(
            "relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 text-primary press-scale transition-all",
            unreadCount > 0 && "ring-2 ring-primary/30",
            className
          )}
          title={`${unreadCount} njoftime të reja`}
        >
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute top-0 right-0 w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center animate-pulse">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-full max-w-sm p-3" align="end">
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="font-semibold text-sm">Njoftime</h3>
            {unreadCount > 0 && (
              <button
                onClick={() => {
                  notifications
                    .filter((n) => !n.read)
                    .forEach((n) => onMarkAsRead(n.id));
                }}
                className="text-xs text-primary font-medium hover:opacity-75"
              >
                Shëno të gjitha si të lexuara
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto space-y-2 pr-2 -mr-2">
            {notifications.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground text-sm">
                Nuk ka njoftime
              </p>
            ) : (
              notifications.map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                  onDismiss={onDismiss}
                  onMarkAsRead={onMarkAsRead}
                />
              ))
            )}
          </div>

          {notifications.length > 0 && (
            <button
              onClick={() => {
                notifications.forEach((n) => onDismiss(n.id));
                setIsOpen(false);
              }}
              className="w-full text-xs font-medium text-muted-foreground hover:text-foreground py-2 rounded border border-border hover:bg-secondary/30 transition"
            >
              Fshi të gjitha
            </button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

// Hook for managing notifications
export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const addNotification = (
    notification: Omit<Notification, "id" | "timestamp" | "read">
  ) => {
    const id = crypto.randomUUID();
    const newNotification: Notification = {
      ...notification,
      id,
      timestamp: new Date(),
      read: false,
    };

    setNotifications((prev) => [newNotification, ...prev].slice(0, 50)); // Keep last 50

    // Auto-dismiss info notifications after 5 seconds
    if (notification.type === "info") {
      const timeout = setTimeout(() => {
        dismissNotification(id);
      }, 5000);
      return () => clearTimeout(timeout);
    }
  };

  const dismissNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const markAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return {
    notifications,
    addNotification,
    dismissNotification,
    markAsRead,
    markAllAsRead,
  };
}
