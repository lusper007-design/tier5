import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { getAppData, saveUser, deleteUser } from "@/lib/store.functions";
import { useAuth } from "@/lib/auth";
import { ALL_ROLES, type Role, type User } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Users,
  UserPlus,
  ShieldCheck,
  Globe,
  Trash2,
  Mail,
  Phone,
  CheckCircle2,
  XCircle,
  KeyRound,
  Filter,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n-provider";

export const Route = createFileRoute("/users")({
  head: () => ({
    meta: [
      { title: "User Management & Role Permissions — FARM STEW Tier 5" },
      {
        name: "description",
        content:
          "Manage system users, assign the 9 organizational roles and configure permissions in FARM STEW Tier 5.",
      },
      { property: "og:title", content: "User Management — FARM STEW Tier 5" },
      {
        property: "og:description",
        content:
          "Manage system users, assign the 9 organizational roles and configure permissions in FARM STEW Tier 5.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: UsersPage,
});

const ROLE_DESCRIPTIONS: Record<Role, string> = {
  Superadmin: "Complete system authority, manage all users, global settings & approvals",
  "System Administrator": "Technical administration, configuration, user accounts & audits",
  "Country Coordinator": "National program oversight, community proposals & approvals",
  "Project Coordinator": "Project execution, operational targets & trainer oversight",
  "Programme Officer": "Field activity tracking, community engagement & training delivery",
  "Monitoring and Evaluation Officer": "Indicator baselines/targets, surveys & impact analytics",
  "Finance Officer": "Budget allocations, multi-currency conversion & expenditure tracking",
  "Field Trainer": "Direct community trainer, household coaching & attendance tracking",
  "Read-only Viewer": "Read-only access to proposals, indicators, dashboards & reports",
  Applicant: "Program proposal creation, draft saving and annual application submission",
};

const COUNTRIES = ["Malawi", "Uganda", "Kenya", "Tanzania", "Zambia", "Zimbabwe", "Global"];

function UsersPage() {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const fetchData = useServerFn(getAppData);
  const saveUserFn = useServerFn(saveUser);
  const deleteUserFn = useServerFn(deleteUser);
  const { t } = useTranslation();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    role: "Programme Officer" as Role,
    country: "Malawi",
    phone: "",
    position: "",
    active: true,
    temporaryPassword: "",
    sendInvite: true,
  });

  // Role-appropriate position suggestions (typed but free-form)
  const ROLE_POSITIONS: Record<Role, string[]> = {
    Superadmin: ["Executive Director", "System Administrator"],
    "System Administrator": ["IT Manager", "Systems Administrator"],
    "Country Coordinator": ["Country Director", "National Coordinator"],
    "Project Coordinator": ["Program Manager", "Project Lead"],
    "Programme Officer": ["Program Officer", "Programs Manager"],
    "Monitoring and Evaluation Officer": ["M&E Officer", "M&E Manager"],
    "Finance Officer": ["Finance Manager", "Accountant"],
    "Field Trainer": ["Senior Field Trainer", "Community Trainer"],
    "Read-only Viewer": ["Observer", "Auditor"],
    Applicant: ["Applicant", "Country Leader"],
  };

  const { data: appData, isLoading } = useQuery({
    queryKey: ["appData"],
    queryFn: () => fetchData(),
  });

  const isSuperadmin = currentUser?.role === "Superadmin";
  const canManage = isSuperadmin || currentUser?.role === "System Administrator";

  const handleOpenCreate = () => {
    setEditingUser(null);
    setFormData({
      name: "",
      email: "",
      role: "Programme Officer",
      country: currentUser?.country || "Malawi",
      phone: "",
      position: "",
      active: true,
      temporaryPassword: "",
      sendInvite: true,
    });
    setDialogOpen(true);
  };

  const handleOpenEdit = (u: User) => {
    setEditingUser(u);
    setFormData({
      name: u.name,
      email: u.email,
      role: u.role,
      country: u.country,
      phone: u.phone || "",
      position: u.position || "",
      active: u.active,
      temporaryPassword: "",
      sendInvite: false,
    });
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email) {
      toast.error("Please enter a name and email");
      return;
    }
    // Validate email format
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email);
    if (!emailOk) {
      toast.error("Please enter a valid email address");
      return;
    }
    // Validate phone format if provided
    if (formData.phone && !/^[+]?[\d\s\-()]{5,30}$/.test(formData.phone)) {
      toast.error("Please enter a valid phone number (digits, spaces, +, -)");
      return;
    }
    if (!editingUser && formData.sendInvite && !formData.temporaryPassword) {
      toast.error("Please set a temporary password for the invited user");
      return;
    }

    try {
      const payload: User = {
        id: editingUser ? editingUser.id : `usr_${Date.now()}`,
        name: formData.name,
        email: formData.email,
        role: formData.role,
        country: formData.country,
        active: formData.active,
        createdAt: editingUser?.createdAt || new Date().toISOString(),
        avatarColor: editingUser?.avatarColor || "#14532D",
        ...(formData.phone ? { phone: formData.phone } : {}),
        ...(formData.position ? { position: formData.position } : {}),
        ...(editingUser?.lastLogin ? { lastLogin: editingUser.lastLogin } : {}),
      };
      if (formData.temporaryPassword) payload.temporaryPassword = formData.temporaryPassword;
      if (!editingUser && formData.sendInvite) payload.inviteSent = true;

      await saveUserFn({ data: payload });
      toast.success(
        editingUser
          ? "User updated successfully"
          : formData.sendInvite
            ? "User created & invitation email sent"
            : "User created successfully",
        {
          description: formData.temporaryPassword
            ? `Temporary password set: ${formData.temporaryPassword}`
            : undefined,
        },
      );
      setDialogOpen(false);
      queryClient.invalidateQueries({ queryKey: ["appData"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save user");
    }
  };

  const handleDelete = async (u: User) => {
    if (u.role === "Superadmin") {
      toast.error("The Superadmin account cannot be deleted");
      return;
    }
    if (!confirm(`Are you sure you want to remove ${u.name}?`)) return;

    try {
      await deleteUserFn({ data: { id: u.id } });
      toast.success("User removed");
      queryClient.invalidateQueries({ queryKey: ["appData"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove user");
    }
  };

  const handleToggleActive = async (u: User) => {
    if (u.role === "Superadmin") {
      toast.error("Superadmin status cannot be toggled");
      return;
    }
    try {
      await saveUserFn({ data: { ...u, active: !u.active } });
      toast.success(`User ${!u.active ? "activated" : "deactivated"}`);
      queryClient.invalidateQueries({ queryKey: ["appData"] });
    } catch (err) {
      toast.error("Failed to update status");
    }
  };

  if (isLoading || !appData) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  const users = appData.users.filter((u) => {
    const matchesRole = roleFilter === "ALL" || u.role === roleFilter;
    const matchesSearch =
      u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase()) ||
      u.country.toLowerCase().includes(search.toLowerCase());
    return matchesRole && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground">
              {t("users.title")}
            </h1>
            <Badge className="bg-primary/10 text-primary border-primary/20 font-bold uppercase text-[11px]">
              {t("users.roles")}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">{t("users.subtitle2")}</p>
        </div>

        {canManage && (
          <Button onClick={handleOpenCreate} className="gap-2 font-bold shadow-md">
            <UserPlus className="h-4 w-4" /> {t("users.add")}
          </Button>
        )}
      </div>

      {/* Role Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Card className="card-elevated border-l-4 border-l-primary">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
              {t("users.totalUsers")}
            </p>
            <p className="font-display text-2xl font-bold mt-1 text-foreground">
              {appData.users.length}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {appData.users.filter((u) => u.active).length} {t("users.activeAccounts")}
            </p>
          </CardContent>
        </Card>
        <Card className="card-elevated border-l-4 border-l-emerald-600">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
              {t("users.superadmin")}
            </p>
            <p className="font-display text-2xl font-bold mt-1 text-foreground">
              {appData.users.filter((u) => u.role === "Superadmin").length}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">yohanechepe@gmail.com</p>
          </CardContent>
        </Card>
        <Card className="card-elevated border-l-4 border-l-blue-600">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
              {t("users.coordinators")}
            </p>
            <p className="font-display text-2xl font-bold mt-1 text-foreground">
              {appData.users.filter((u) => u.role.includes("Coordinator")).length}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {t("users.countryProjectLeads")}
            </p>
          </CardContent>
        </Card>
        <Card className="card-elevated border-l-4 border-l-amber-600">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
              {t("users.officers")}
            </p>
            <p className="font-display text-2xl font-bold mt-1 text-foreground">
              {appData.users.filter((u) => u.role.includes("Officer")).length}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">{t("users.progMefinance")}</p>
          </CardContent>
        </Card>
        <Card className="card-elevated border-l-4 border-l-indigo-600">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
              {t("users.fieldTrainers2")}
            </p>
            <p className="font-display text-2xl font-bold mt-1 text-foreground">
              {appData.users.filter((u) => u.role === "Field Trainer").length}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {t("users.communityCoaches")}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filter / Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-card p-3 rounded-xl border border-border">
        <div className="flex-1 max-w-sm">
          <Input
            placeholder={t("users.searchPh2")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-9"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <span className="text-xs font-semibold text-muted-foreground">
            {t("users.filterRole2")}
          </span>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-[200px] h-9 text-xs">
              <SelectValue placeholder={t("users.allRolesPlaceholder")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">
                {t("users.allRolesCount", { count: appData.users.length })}
              </SelectItem>
              {ALL_ROLES.map((r) => (
                <SelectItem key={r} value={r}>
                  {r} ({appData.users.filter((u) => u.role === r).length})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Users Table / Card List */}
      <Card className="card-elevated">
        <CardHeader className="pb-3 border-b border-border">
          <CardTitle className="text-lg">
            {t("users.systemUsers")} ({users.length})
          </CardTitle>
          <CardDescription>
            {isSuperadmin ? t("users.youFullPriv2") : t("users.showingTeam")}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border">
            {users.map((u) => {
              const isSuper = u.role === "Superadmin";
              return (
                <div
                  key={u.id}
                  className="p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <Avatar className="h-11 w-11 border border-border">
                      <AvatarFallback
                        style={{ backgroundColor: u.avatarColor || "#14532D" }}
                        className="text-white font-bold text-sm"
                      >
                        {u.name.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-bold text-sm text-foreground">{u.name}</p>
                        {isSuper && (
                          <Badge className="bg-emerald-600 text-white text-[10px] gap-1 font-bold">
                            <ShieldCheck className="h-3 w-3" /> {t("users.initialSuperadmin")}
                          </Badge>
                        )}
                        <Badge
                          variant="outline"
                          className="text-[11px] font-semibold border-primary/40"
                        >
                          {u.role}
                        </Badge>
                        <Badge
                          variant={u.active ? "default" : "secondary"}
                          className={`text-[10px] ${u.active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
                        >
                          {u.active ? t("users.active") : t("users.inactive2")}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                        <span className="flex items-center gap-1">
                          <Mail className="h-3 w-3" /> {u.email}
                        </span>
                        {u.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="h-3 w-3" /> {u.phone}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Globe className="h-3 w-3" /> {u.country}
                        </span>
                        {u.inviteSent && (
                          <Badge className="text-[10px] bg-primary/10 text-primary border-primary/20 gap-1">
                            <Mail className="h-2.5 w-2.5" /> Invited
                          </Badge>
                        )}
                        {u.hasTemporaryPassword && (
                          <Badge className="text-[10px] bg-amber-500/10 text-amber-600 border-amber-500/20 gap-1">
                            <KeyRound className="h-2.5 w-2.5" /> Temp PW
                          </Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground/80 italic pt-0.5">
                        {ROLE_DESCRIPTIONS[u.role]}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    {canManage && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenEdit(u)}
                          className="h-8 text-xs font-semibold"
                        >
                          {t("users.editRole")}
                        </Button>
                        {!isSuper && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleToggleActive(u)}
                              className="h-8 text-xs"
                            >
                              {u.active ? t("users.deactivate") : t("users.activate")}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(u)}
                              className="h-8 text-xs text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}

            {users.length === 0 && (
              <div className="p-8 text-center text-sm text-muted-foreground">
                {t("users.noUsers")}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <form onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-primary" />
                {editingUser ? t("users.editUser") : t("users.addNew")}
              </DialogTitle>
              <DialogDescription>{t("users.dialogDesc")}</DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4 text-xs">
              <div>
                <label className="font-bold text-foreground">{t("users.fullName")} *</label>
                <Input
                  required
                  placeholder={t("users.fullNamePh")}
                  value={formData.name}
                  onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                  className="mt-1"
                />
              </div>

              <div>
                <label className="font-bold text-foreground">{t("users.emailAddress")} *</label>
                <Input
                  required
                  type="email"
                  disabled={editingUser?.role === "Superadmin"}
                  placeholder={t("users.emailPh")}
                  value={formData.email}
                  onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                  className="mt-1"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-foreground">{t("users.systemRole")} *</label>
                  <Select
                    disabled={editingUser?.role === "Superadmin"}
                    value={formData.role}
                    onValueChange={(val) => setFormData((p) => ({ ...p, role: val as Role }))}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ALL_ROLES.map((r) => {
                        // Ordinary non-superadmins cannot assign Superadmin role
                        if (r === "Superadmin" && !isSuperadmin) return null;
                        return (
                          <SelectItem key={r} value={r}>
                            {r}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="font-bold text-foreground">
                    {t("users.countryJurisdiction")} *
                  </label>
                  <Select
                    value={formData.country}
                    onValueChange={(val) => setFormData((p) => ({ ...p, country: val }))}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {COUNTRIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <label className="font-bold text-foreground">{t("users.phoneNumber")}</label>
                <Input
                  placeholder={t("users.phonePh")}
                  value={formData.phone}
                  onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
                  className="mt-1"
                />
              </div>

              {!editingUser && (
                <div className="space-y-3 p-3 rounded-lg border border-primary/30 bg-primary/5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-bold text-foreground text-[11px] uppercase tracking-wide flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-primary" /> Send Email Invitation
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Cloud SMTP sends a branded invite to the user's email.
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant={formData.sendInvite ? "default" : "outline"}
                      size="sm"
                      className="h-7 text-xs"
                      onClick={() => setFormData((p) => ({ ...p, sendInvite: !p.sendInvite }))}
                    >
                      {formData.sendInvite ? "Enabled" : "Disabled"}
                    </Button>
                  </div>
                  <div>
                    <label className="font-bold text-foreground flex items-center gap-1.5">
                      <KeyRound className="h-3.5 w-3.5 text-primary" /> Temporary Password *
                    </label>
                    <Input
                      required={!editingUser && formData.sendInvite}
                      placeholder="e.g. TempPass2026!"
                      value={formData.temporaryPassword}
                      onChange={(e) =>
                        setFormData((p) => ({ ...p, temporaryPassword: e.target.value }))
                      }
                      className="mt-1 font-mono"
                    />
                    <p className="text-[11px] text-muted-foreground mt-1">
                      User signs in with this, then sets a permanent password. Share securely.
                    </p>
                  </div>
                </div>
              )}

              {editingUser && formData.temporaryPassword !== "" && (
                <div className="space-y-2 p-3 rounded-lg border border-amber-500/30 bg-amber-500/5">
                  <label className="font-bold text-foreground flex items-center gap-1.5">
                    <KeyRound className="h-3.5 w-3.5 text-amber-600" /> Reset Temporary Password
                  </label>
                  <Input
                    placeholder="Leave blank to keep existing password"
                    value={formData.temporaryPassword}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, temporaryPassword: e.target.value }))
                    }
                    className="font-mono"
                  />
                </div>
              )}

              <div className="p-3 rounded-lg border border-border bg-muted/20">
                <p className="font-bold text-foreground text-[11px] uppercase tracking-wide">
                  {t("users.rolePermissions")}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {t(
                    `role.${formData.role === "System Administrator" ? "System Administrator2" : formData.role === "Country Coordinator" ? "Country Coordinator2" : formData.role}`,
                  )}
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                {t("proposals.cancel")}
              </Button>
              <Button type="submit" className="font-bold">
                {editingUser ? t("users.saveChanges") : t("users.createProvision")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
