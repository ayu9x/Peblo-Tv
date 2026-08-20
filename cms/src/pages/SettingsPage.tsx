import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '../components/ui/card';
import { Label } from '../components/ui/label';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { User, Shield, Bell, Moon, LogOut, Key } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { fetchAuditLogs } from '../api/client';
import { format } from 'date-fns';

function ToggleSwitch({ checked, onChange }: { checked: boolean, onChange: (c: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${
        checked ? 'bg-primary' : 'bg-input'
      }`}
    >
      <span
        className={`pointer-events-none block h-5 w-5 rounded-full bg-background shadow-lg ring-0 transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export default function SettingsPage() {
  const { role, logout, displayName, setDisplayName } = useAuth();
  
  const [localName, setLocalName] = useState(displayName);
  
  // Local state for preferences
  const [darkMode, setDarkMode] = useState(() => document.documentElement.classList.contains('dark'));
  const [publishAlerts, setPublishAlerts] = useState(true);
  const [validationAlerts, setValidationAlerts] = useState(false);

  // Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    const currentStoredPwd = localStorage.getItem(`${role}_pwd`) || role;
    
    if (currentPassword !== currentStoredPwd) {
      alert("Incorrect current password!");
      return;
    }

    if (newPassword !== confirmPassword) {
      alert("New passwords don't match!");
      return;
    }
    
    localStorage.setItem(`${role}_pwd`, newPassword);
    alert("Password updated successfully! Please log in again.");
    logout();
  };

  const handleNameSave = () => {
    setDisplayName(localName);
    alert("Display Name updated successfully.");
  };

  const handleForgotPassword = () => {
    alert(`Password reset link sent! (Demo: Password has been reset to default '${role}')`);
    localStorage.removeItem(`${role}_pwd`);
    logout();
  };

  return (
    <div className="p-8 space-y-8 max-w-4xl mx-auto h-full">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">Manage your account settings and preferences.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" /> Account Profile
              </CardTitle>
              <CardDescription>Your personal information and role.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Current Role</Label>
                <div className="flex items-center gap-2">
                  <Badge variant={role === 'admin' ? 'default' : 'secondary'} className="uppercase">
                    {role}
                  </Badge>
                  {role === 'admin' && <Shield className="h-4 w-4 text-primary" />}
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="name">Display Name</Label>
                <div className="flex gap-2">
                  <Input 
                    id="name" 
                    value={localName} 
                    onChange={(e) => setLocalName(e.target.value)} 
                  />
                  <Button variant="secondary" onClick={handleNameSave} disabled={localName === displayName}>
                    Save
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" defaultValue={`${role}@peblotv.com`} readOnly className="bg-muted/50" />
              </div>
            </CardContent>
            <CardFooter className="border-t bg-muted/20 px-6 py-4">
              <Button variant="outline" className="w-full sm:w-auto text-destructive border-destructive/30 hover:bg-destructive/10" onClick={logout}>
                <LogOut className="mr-2 h-4 w-4" /> Sign Out
              </Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-5 w-5" /> Security
              </CardTitle>
              <CardDescription>Update your password and security settings.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePasswordChange} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="current-password">Current Password</Label>
                  <Input 
                    id="current-password" 
                    type="password" 
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-password">New Password</Label>
                  <Input 
                    id="new-password" 
                    type="password" 
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Confirm New Password</Label>
                  <Input 
                    id="confirm-password" 
                    type="password" 
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
                <div className="pt-2 flex flex-col sm:flex-row gap-3 items-center justify-between">
                  <Button type="button" variant="link" className="px-0 text-muted-foreground h-auto" onClick={handleForgotPassword}>
                    Forgot Password?
                  </Button>
                  <Button type="submit" className="w-full sm:w-auto">Update Password</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Moon className="h-5 w-5" /> Preferences
              </CardTitle>
              <CardDescription>Customize your CMS experience.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Dark Mode</Label>
                  <p className="text-xs text-muted-foreground">Adjust the appearance of the CMS.</p>
                </div>
                <ToggleSwitch checked={darkMode} onChange={setDarkMode} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" /> Notifications
              </CardTitle>
              <CardDescription>Manage your email alerts.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Publish Alerts</Label>
                  <p className="text-xs text-muted-foreground">Get notified when a catalogue is published.</p>
                </div>
                <ToggleSwitch checked={publishAlerts} onChange={setPublishAlerts} />
              </div>
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Validation Errors</Label>
                  <p className="text-xs text-muted-foreground">Receive daily summaries of catalogue issues.</p>
                </div>
                <ToggleSwitch checked={validationAlerts} onChange={setValidationAlerts} />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {role === 'admin' && (
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" /> Admin Audit Logs
            </CardTitle>
            <CardDescription>Recent changes made to shows and episodes.</CardDescription>
          </CardHeader>
          <CardContent>
            <AuditLogTable />
          </CardContent>
        </Card>
      )}

    </div>
  );
}

function AuditLogTable() {
  const { data: logs, isLoading } = useQuery({
    queryKey: ['audit-logs'],
    queryFn: () => fetchAuditLogs(20),
  });

  if (isLoading) return <div className="text-sm text-muted-foreground p-4">Loading logs...</div>;
  if (!logs || logs.length === 0) return <div className="text-sm text-muted-foreground p-4">No audit logs found.</div>;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="text-xs text-muted-foreground uppercase bg-muted/50">
          <tr>
            <th className="px-4 py-3 rounded-tl-md">Time</th>
            <th className="px-4 py-3">User</th>
            <th className="px-4 py-3">Action</th>
            <th className="px-4 py-3">Entity</th>
            <th className="px-4 py-3 rounded-tr-md">Changes</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {logs.map((log: any) => (
            <tr key={log.id} className="hover:bg-muted/20">
              <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                {format(new Date(log.changed_at), 'MMM d, HH:mm:ss')}
              </td>
              <td className="px-4 py-3 font-medium">{log.changed_by}</td>
              <td className="px-4 py-3">
                <Badge variant={log.action === 'CREATE' ? 'success' : log.action === 'DELETE' ? 'destructive' : 'secondary'} className="text-[10px] px-1.5 py-0">
                  {log.action}
                </Badge>
              </td>
              <td className="px-4 py-3">
                {log.entity_type} #{log.entity_id}
              </td>
              <td className="px-4 py-3 max-w-xs sm:max-w-md">
                <pre className="max-h-24 overflow-y-auto overflow-x-hidden bg-background/50 p-2 rounded border border-muted/50 text-[10px] text-muted-foreground font-mono whitespace-pre-wrap break-all">
                  {JSON.stringify(log.changes, null, 2)}
                </pre>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
