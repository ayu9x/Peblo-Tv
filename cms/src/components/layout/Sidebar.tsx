import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  LayoutDashboard, 
  Film, 
  PlaySquare, 
  Image as ImageIcon,
  CheckCircle,
  UploadCloud,
  History,
  Settings,
  Shield,
  UserCircle,
  FileText
} from 'lucide-react';
import { cn } from '../../lib/utils';

export function Sidebar() {
  const { role, isAdmin, displayName } = useAuth();

  const navGroups = [
    {
      title: 'Content',
      items: [
        { label: 'Dashboard', icon: LayoutDashboard, to: '/' },
        { label: 'Shows', icon: Film, to: '/shows' },
        { label: 'Episodes', icon: PlaySquare, to: '/episodes' },
        { label: 'Media', icon: ImageIcon, to: '/media' },
      ]
    },
    {
      title: 'Publishing',
      items: [
        { label: 'Validation', icon: CheckCircle, to: '/validation' },
        { label: 'Publish', icon: UploadCloud, to: '/publish', disabled: !isAdmin },
        { label: 'Publish History', icon: History, to: '/publish/history', disabled: !isAdmin },
        { label: 'Audit Logs', icon: FileText, to: '/audit-logs', disabled: !isAdmin },
      ]
    },
    {
      title: 'System',
      items: [
        { label: 'Settings', icon: Settings, to: '/settings' },
      ]
    }
  ];

  return (
    <aside className="flex flex-col w-64 border-r bg-card h-screen shrink-0 sticky top-0 overflow-y-auto">
      <div className="p-6">
        <h2 className="text-xl font-bold tracking-tight text-foreground">Peblo TV</h2>
        <p className="text-sm text-muted-foreground">CMS</p>
      </div>

      <nav className="flex-1 px-4 space-y-8">
        {navGroups.map((group) => (
          <div key={group.title}>
            <h3 className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {group.title}
            </h3>
            <div className="space-y-1">
              {group.items.map((item) => (
                <NavLink
                  key={item.label}
                  to={item.to}
                  onClick={(e) => item.disabled && e.preventDefault()}
                  className={({ isActive }) => cn(
                    "flex items-center gap-3 rounded-md px-2 py-2 text-sm font-medium transition-colors",
                    item.disabled ? "opacity-50 cursor-not-allowed text-muted-foreground" : 
                    isActive ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-4 border-t mt-auto">
        <div className="flex items-center gap-3">
          <UserCircle className="h-9 w-9 text-muted-foreground" />
          <div className="flex flex-col">
            <span className="text-sm font-medium leading-none">{displayName}</span>
            <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
              <Shield className="h-3 w-3" />
              <span className="capitalize">{role || 'Editor'}</span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
