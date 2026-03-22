"use client";

import { useState, useEffect } from "react";
import { Header } from "@/components/plm/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { usePLM } from "@/lib/plm-context";
import { Plus, Users, Shield, Check, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface Role {
  id: string;
  name: string;
  description: string;
  is_system: boolean;
  user_count: number;
  permissions: {
    viewProducts: boolean; editProducts: boolean;
    viewBom: boolean; editBom: boolean;
    viewEco: boolean; editEco: boolean; createEco: boolean; approveEco: boolean;
    viewReports: boolean; manageSettings: boolean; manageUsers: boolean;
  };
}

export default function RolesPage() {
  const { user } = usePLM();
  const isAdmin = user?.role === "Admin";
  
  const [roles, setRoles] = useState<Role[]>([]);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(true);

  // Dialog state
  const [isAddRoleOpen, setIsAddRoleOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDesc, setNewRoleDesc] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchRoles();
  }, []);

  const fetchRoles = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/roles");
      if (res.ok) {
        const data = await res.json();
        setRoles(data);
        if (data.length > 0 && !selectedRole) {
          setSelectedRole(data[0]);
        }
      }
    } catch (error) {
      console.error("Failed to load roles", error);
      toast.error("Failed to load roles");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRole = async () => {
    if (!newRoleName.trim()) {
      toast.error("Role name is required");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch("/api/roles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          name: newRoleName, 
          description: newRoleDesc,
          permissions: {} // Default empty permissions will be merged with standard framework
        })
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to create role");
      }

      toast.success("Role created successfully");
      setIsAddRoleOpen(false);
      setNewRoleName("");
      setNewRoleDesc("");
      await fetchRoles(); // Refresh the list
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTogglePermission = async (permKey: keyof Role['permissions']) => {
    if (!isAdmin || !selectedRole) return;

    // Optimistic UI update
    const newPermissions = {
      ...selectedRole.permissions,
      [permKey]: !selectedRole.permissions[permKey]
    };

    const updatedRole = { ...selectedRole, permissions: newPermissions };
    setSelectedRole(updatedRole);
    setRoles(roles.map(r => r.id === updatedRole.id ? updatedRole : r));

    try {
      const res = await fetch(`/api/roles/${selectedRole.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permissions: newPermissions })
      });

      if (!res.ok) {
        throw new Error("Failed to update permission");
      }
      toast.success("Permissions updated");
    } catch (error) {
      console.error("Failed to update permission", error);
      toast.error("Failed to save permission change.");
      // Revert on failure
      setSelectedRole(selectedRole);
      setRoles(roles);
    }
  };

  const handleDeleteRole = async () => {
    if (!selectedRole || selectedRole.is_system) return;
    
    if (selectedRole.user_count > 0) {
      toast.error("Cannot delete a role that has active users.");
      return;
    }

    if (!confirm(`Are you sure you want to delete the role "${selectedRole.name}"?`)) return;

    try {
      const res = await fetch(`/api/roles/${selectedRole.id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to delete");
      }
      
      toast.success("Role deleted");
      const updatedRoles = roles.filter(r => r.id !== selectedRole.id);
      setRoles(updatedRoles);
      setSelectedRole(updatedRoles[0] || null);
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  if (loading && roles.length === 0) {
    return (
      <div className="flex flex-col h-full bg-background">
        <Header title="Users & Roles" breadcrumbs={[{ label: "System" }, { label: "Users & Roles" }]} />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground opacity-50" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full h-screen bg-background flex-1 overflow-hidden">
      <Header
        title="Users & Roles"
        breadcrumbs={[
          { label: "Settings", href: "/settings" },
          { label: "Users & Roles" },
        ]}
      />

      <div className="flex-1 flex overflow-hidden p-6 gap-6">
        {/* LEFT PANEL: ROLES LIST */}
        <div className="w-80 flex flex-col gap-4 shrink-0">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold tracking-tight">Roles</h2>
            {isAdmin && (
              <Button variant="ghost" size="icon" onClick={() => setIsAddRoleOpen(true)} className="h-8 w-8 text-muted-foreground hover:text-primary">
                <Plus className="h-4 w-4" />
              </Button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto pr-2 space-y-3">
            {roles.map((role) => (
              <button
                key={role.id}
                onClick={() => setSelectedRole(role)}
                className={cn(
                  "w-full text-left p-4 rounded-xl border transition-all duration-200 outline-none",
                  selectedRole?.id === role.id 
                    ? "border-primary/50 bg-primary/5 shadow-[0_0_15px_-3px_var(--primary)] ring-1 ring-primary/20" 
                    : "border-border bg-card hover:border-primary/30 hover:bg-muted/50"
                )}
              >
                <div className="flex items-start justify-between">
                  <span className={cn(
                    "font-semibold",
                    selectedRole?.id === role.id ? "text-primary" : "text-foreground"
                  )}>
                    {role.name}
                  </span>
                  {role.is_system && (
                    <Badge variant="secondary" className="text-[10px] px-1.5 h-4 bg-secondary text-muted-foreground">System</Badge>
                  )}
                </div>
                <div className="mt-1 flex items-center text-xs text-muted-foreground">
                  <Users className="mr-1.5 h-3.5 w-3.5 opacity-70" />
                  {role.user_count} {role.user_count === 1 ? 'user' : 'users'}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* RIGHT PANEL: ROLE DETAILS */}
        <div className="flex-1 min-w-0">
          {selectedRole ? (
            <Card className="h-full flex flex-col border-border bg-card rounded-2xl overflow-hidden shadow-sm">
              <CardContent className="flex-1 overflow-y-auto p-8">
                <div className="flex justify-between items-start mb-8">
                  <div>
                    <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
                      {selectedRole.name}
                      {selectedRole.is_system && (
                        <Badge variant="outline" className="text-xs font-medium border-primary/20 bg-primary/5 text-primary">System Role</Badge>
                      )}
                    </h1>
                    <p className="text-muted-foreground mt-2 text-sm">{selectedRole.description}</p>
                    <p className="text-sm text-foreground/70 font-medium mt-4">
                      {selectedRole.user_count} users assigned
                    </p>
                  </div>
                  {!selectedRole.is_system && isAdmin && (
                    <Button variant="destructive" size="sm" onClick={handleDeleteRole} disabled={selectedRole.user_count > 0}>
                      Delete Role
                    </Button>
                  )}
                </div>

                <div className="space-y-6">
                  <h3 className="text-lg font-semibold tracking-tight">Assigned Permissions</h3>
                  
                  {/* View Permissions */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">View</h4>
                    <PermissionRow 
                      label="View Products" 
                      checked={selectedRole.permissions.viewProducts} 
                      onChange={() => handleTogglePermission("viewProducts")} 
                      disabled={!isAdmin}
                    />
                    <PermissionRow 
                      label="View BoM" 
                      checked={selectedRole.permissions.viewBom} 
                      onChange={() => handleTogglePermission("viewBom")} 
                      disabled={!isAdmin}
                    />
                    <PermissionRow 
                      label="View ECO" 
                      checked={selectedRole.permissions.viewEco} 
                      onChange={() => handleTogglePermission("viewEco")} 
                      disabled={!isAdmin}
                    />
                    <PermissionRow 
                      label="View Reports" 
                      checked={selectedRole.permissions.viewReports} 
                      onChange={() => handleTogglePermission("viewReports")} 
                      disabled={!isAdmin}
                    />
                  </div>

                  {/* Edit Permissions */}
                  <div className="space-y-3 pt-4 border-t border-border/50">
                    <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Edit</h4>
                    <PermissionRow 
                      label="Edit Products" 
                      checked={selectedRole.permissions.editProducts} 
                      onChange={() => handleTogglePermission("editProducts")} 
                      disabled={!isAdmin}
                    />
                    <PermissionRow 
                      label="Edit BoM" 
                      checked={selectedRole.permissions.editBom} 
                      onChange={() => handleTogglePermission("editBom")} 
                      disabled={!isAdmin}
                    />
                    <PermissionRow 
                      label="Edit ECO (Modify existing changes)" 
                      checked={selectedRole.permissions.editEco} 
                      onChange={() => handleTogglePermission("editEco")} 
                      disabled={!isAdmin}
                    />
                    <PermissionRow 
                      label="Create ECO (Start new change orders)" 
                      checked={selectedRole.permissions.createEco} 
                      onChange={() => handleTogglePermission("createEco")} 
                      disabled={!isAdmin}
                    />
                  </div>

                  {/* Admin / Management Permissions */}
                  <div className="space-y-3 pt-4 border-t border-border/50">
                    <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Management</h4>
                    <PermissionRow 
                      label="Approve / Reject ECOs" 
                      checked={selectedRole.permissions.approveEco} 
                      onChange={() => handleTogglePermission("approveEco")} 
                      disabled={!isAdmin}
                    />
                    <PermissionRow 
                      label="Manage System Settings" 
                      checked={selectedRole.permissions.manageSettings} 
                      onChange={() => handleTogglePermission("manageSettings")} 
                      disabled={!isAdmin}
                    />
                    <PermissionRow 
                      label="Manage Users & Roles" 
                      checked={selectedRole.permissions.manageUsers} 
                      onChange={() => handleTogglePermission("manageUsers")} 
                      disabled={!isAdmin}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="h-full flex items-center justify-center border border-dashed border-border rounded-xl">
              <p className="text-muted-foreground text-sm">Select a role to view its permissions.</p>
            </div>
          )}
        </div>
      </div>

      {/* Add Role Dialog */}
      <Dialog open={isAddRoleOpen} onOpenChange={setIsAddRoleOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Create New Role</DialogTitle>
            <DialogDescription>
              Define a new custom role. You can assign specific permissions after creating it.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <label htmlFor="name" className="text-sm font-medium">Role Name</label>
              <Input
                id="name"
                value={newRoleName}
                onChange={(e) => setNewRoleName(e.target.value)}
                placeholder="e.g. Quality Inspector"
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="description" className="text-sm font-medium">Description</label>
              <Textarea
                id="description"
                value={newRoleDesc}
                onChange={(e) => setNewRoleDesc(e.target.value)}
                placeholder="Briefly describe the purpose of this role..."
                className="resize-none"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddRoleOpen(false)} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button onClick={handleCreateRole} disabled={isSubmitting || !newRoleName.trim()}>
              {isSubmitting ? "Creating..." : "Create Role"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PermissionRow({ label, checked, onChange, disabled }: { label: string, checked: boolean, onChange: () => void, disabled: boolean }) {
  return (
    <div 
      className={cn(
        "flex items-center gap-3 p-3 rounded-lg border transition-colors",
        checked ? "bg-primary/5 border-primary/20" : "bg-muted/10 border-border/50",
        !disabled && "cursor-pointer hover:bg-muted/30"
      )}
      onClick={() => {
        if (!disabled) onChange();
      }}
    >
      <div className={cn(
        "w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors",
        checked ? "bg-primary border-primary text-primary-foreground" : "bg-card border-input",
        disabled && "opacity-50"
      )}>
        {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
      </div>
      <span className={cn("text-sm font-medium select-none", checked ? "text-primary" : "text-muted-foreground", disabled && "opacity-70")}>
        {label}
      </span>
    </div>
  );
}
