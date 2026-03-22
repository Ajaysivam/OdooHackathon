"use client";

import { useState, useEffect } from "react";
import { Header } from "@/components/plm/header";
import { DataTable } from "@/components/plm/data-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { usePLM } from "@/lib/plm-context";
import { Plus, Settings2, Shield, Lock } from "lucide-react";

interface EcoStageConfig {
  id: string;
  name: string;
  sequence: number;
  approvalRequired: boolean;
  isFinalStage: boolean;
}

interface ApprovalRule {
  id: string;
  stage: string;
  role: string;
  mandatory: boolean;
}

export default function SettingsPage() {
  const { user } = usePLM();
  const isAdmin = user?.role === "Admin";
  
  const [ecoStages, setEcoStages] = useState<EcoStageConfig[]>([]);
  const [approvalRules, setApprovalRules] = useState<ApprovalRule[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/settings/stages").then(res => res.json()),
      fetch("/api/settings/rules").then(res => res.json())
    ]).then(([stagesData, rulesData]) => {
      setEcoStages(stagesData);
      setApprovalRules(rulesData);
      setLoading(false);
    }).catch(error => {
      console.error("Failed to load settings from API", error);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col">
        <Header title="Settings" breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Settings" }]} />
        <div className="flex-1 flex items-center justify-center p-12">
          <p className="text-muted-foreground">Loading settings...</p>
        </div>
      </div>
    );
  }

  const handleToggleApprovalRequired = async (id: string, currentVal: boolean) => {
    if (!isAdmin) return;
    try {
      await fetch("/api/settings/stages", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggleApprovalRequired", id, approvalRequired: !currentVal })
      });
      setEcoStages(prev => prev.map(s => s.id === id ? { ...s, approvalRequired: !currentVal } : s));
    } catch (e) {
      console.error("Failed to update status", e);
    }
  };

  const handleToggleMandatoryRule = async (id: string, currentVal: boolean) => {
    if (!isAdmin) return;
    try {
      await fetch("/api/settings/rules", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggleMandatory", id, mandatory: !currentVal })
      });
      setApprovalRules(prev => prev.map(r => r.id === id ? { ...r, mandatory: !currentVal } : r));
    } catch (e) {
      console.error("Failed to update rule", e);
    }
  };

  return (
    <div className="flex flex-col">
      <Header
        title="Settings"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Settings" },
        ]}
      />

      <div className="flex-1 space-y-6 p-6">
        {/* Admin Access Check */}
        {!isAdmin && (
          <Card className="border-warning/30 bg-warning/10">
            <CardContent className="flex items-center gap-4 p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-warning/20">
                <Lock className="h-6 w-6 text-warning" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-warning">Admin Access Required</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Settings configuration is restricted to Admin users. Current role: {user?.role}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* ECO Stages Configuration */}
        <Card className="border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-info/10">
                <Settings2 className="h-5 w-5 text-info" />
              </div>
              <div>
                <CardTitle className="text-lg">ECO Stages Configuration</CardTitle>
                <CardDescription>Configure the workflow stages for Engineering Change Orders</CardDescription>
              </div>
            </div>
            {isAdmin && (
              <Button variant="outline" size="sm">
                <Plus className="mr-2 h-4 w-4" />
                Add Stage
              </Button>
            )}
          </CardHeader>
          <CardContent className="p-0">
            <DataTable
              columns={[
                {
                  key: "name",
                  header: "Stage Name",
                  render: (row: EcoStageConfig) => (
                    <span className="font-medium text-foreground">{row.name}</span>
                  ),
                },
                {
                  key: "sequence",
                  header: "Sequence",
                  render: (row: EcoStageConfig) => (
                    <Badge variant="secondary">{row.sequence}</Badge>
                  ),
                },
                {
                  key: "approvalRequired",
                  header: "Approval Required",
                  render: (row: EcoStageConfig) => (
                    <div className="flex items-center justify-start">
                      <Checkbox 
                        checked={row.approvalRequired} 
                        disabled={!isAdmin} 
                        onCheckedChange={() => handleToggleApprovalRequired(row.id, row.approvalRequired)} 
                      />
                    </div>
                  ),
                },
                {
                  key: "isFinalStage",
                  header: "Final Stage",
                  render: (row: EcoStageConfig) => (
                    <div className="flex items-center justify-start">
                      {row.isFinalStage ? (
                        <Badge variant="outline" className="bg-success/10 text-success border-success/30">
                          Yes
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground">No</span>
                      )}
                    </div>
                  ),
                },
              ]}
              data={ecoStages}
              className="border-0 rounded-none"
            />
          </CardContent>
        </Card>

        {/* Approval Rules Configuration */}
        <Card className="border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10">
                <Shield className="h-5 w-5 text-success" />
              </div>
              <div>
                <CardTitle className="text-lg">Approval Rules</CardTitle>
                <CardDescription>Define which roles can approve at each stage</CardDescription>
              </div>
            </div>
            {isAdmin && (
              <Button variant="outline" size="sm">
                <Plus className="mr-2 h-4 w-4" />
                Add Rule
              </Button>
            )}
          </CardHeader>
          <CardContent className="p-0">
            <DataTable
              columns={[
                {
                  key: "stage",
                  header: "Stage",
                  render: (row: ApprovalRule) => (
                    <Badge variant="outline">{row.stage}</Badge>
                  ),
                },
                {
                  key: "role",
                  header: "Role",
                  render: (row: ApprovalRule) => (
                    <span className="font-medium text-foreground">{row.role}</span>
                  ),
                },
                {
                  key: "mandatory",
                  header: "Mandatory",
                  render: (row: ApprovalRule) => (
                    <div className="flex items-center justify-start cursor-pointer group" onClick={() => isAdmin && handleToggleMandatoryRule(row.id, row.mandatory)}>
                      {row.mandatory ? (
                        <Badge variant="outline" className="bg-warning/10 text-warning border-warning/30 group-hover:bg-warning/20">
                          Required
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-muted-foreground group-hover:bg-muted/80">
                          Optional
                        </Badge>
                      )}
                    </div>
                  ),
                },
              ]}
              data={approvalRules}
              className="border-0 rounded-none"
            />
          </CardContent>
        </Card>

        {/* System Information */}
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-lg">System Information</CardTitle>
            <CardDescription>Neural Forge system details and configuration</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-lg border border-border bg-secondary/50 p-4">
                <p className="text-sm text-muted-foreground">System Version</p>
                <p className="mt-1 text-lg font-semibold text-foreground">v2.4.0</p>
              </div>
              <div className="rounded-lg border border-border bg-secondary/50 p-4">
                <p className="text-sm text-muted-foreground">Environment</p>
                <p className="mt-1 text-lg font-semibold text-foreground">Production</p>
              </div>
              <div className="rounded-lg border border-border bg-secondary/50 p-4">
                <p className="text-sm text-muted-foreground">Last Updated</p>
                <p className="mt-1 text-lg font-semibold text-foreground">March 21, 2026</p>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <h4 className="text-sm font-medium text-foreground mb-3">Active Modules</h4>
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">Product Management</Badge>
                <Badge variant="secondary">Bill of Materials</Badge>
                <Badge variant="secondary">Engineering Change Orders</Badge>
                <Badge variant="secondary">Version Control</Badge>
                <Badge variant="secondary">Approval Workflows</Badge>
                <Badge variant="secondary">Audit Logging</Badge>
                <Badge variant="secondary">Reports</Badge>
                <Badge variant="outline" className="text-success border-success/30">PostgreSQL Backend</Badge>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <h4 className="text-sm font-medium text-foreground mb-3">User Roles</h4>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Engineering User</span>
                  <span className="text-sm text-foreground">Create and edit products, BoMs, ECOs</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Approver</span>
                  <span className="text-sm text-foreground">Approve or reject ECOs</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Operations User</span>
                  <span className="text-sm text-foreground">Apply approved ECOs to production</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Admin</span>
                  <span className="text-sm text-foreground">Full system access and configuration</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
