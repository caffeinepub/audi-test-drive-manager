import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Check,
  Loader2,
  Pencil,
  Shield,
  ShieldCheck,
  Trash2,
  User,
  UserPlus,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useActor } from "../hooks/useActor";
import {
  useAddUserByPrincipal,
  useRegisteredUsers,
  useRemoveUser,
  useSaveProfile,
  useSetUserIdForPrincipal,
  useUserProfile,
  useUserRole,
} from "../hooks/useData";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { UserRole } from "../types";

function getRoleLabel(role: unknown): string {
  if (!role || typeof role !== "object") return "Unknown";
  if ("admin" in (role as object)) return "Admin";
  if ("user" in (role as object)) return "User";
  if ("guest" in (role as object)) return "Guest";
  return "Unknown";
}

function getRoleBadgeClass(role: unknown): string {
  if (!role || typeof role !== "object")
    return "border-border text-muted-foreground";
  if ("admin" in (role as object))
    return "border-yellow-500/50 text-yellow-400 bg-yellow-500/10";
  if ("user" in (role as object))
    return "border-blue-500/50 text-blue-400 bg-blue-500/10";
  return "border-border text-muted-foreground";
}

export default function Users() {
  const { data: role = UserRole.user } = useUserRole();
  const { data: profile } = useUserProfile();
  const saveProfile = useSaveProfile();
  const { identity } = useInternetIdentity();
  const { actor } = useActor();
  const { data: registeredUsers = [], isLoading: loadingUsers } =
    useRegisteredUsers();
  const addUser = useAddUserByPrincipal();
  const removeUser = useRemoveUser();
  const setUserId = useSetUserIdForPrincipal();

  const [name, setName] = useState(profile?.name ?? "");
  const [email, setEmail] = useState(profile?.email ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [dirty, setDirty] = useState(false);

  const [newPrincipal, setNewPrincipal] = useState("");
  const [newRole, setNewRole] = useState<"admin" | "user">("user");

  // User ID editing state
  const [userIds, setUserIds] = useState<Record<string, string>>({});
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editUserIdValue, setEditUserIdValue] = useState("");
  const [loadingUserIds, setLoadingUserIds] = useState(false);

  const isAdmin =
    role === UserRole.admin ||
    (role as unknown as string) === "admin" ||
    (typeof role === "object" && role !== null && "admin" in (role as object));

  // Load user IDs when registered users load
  useEffect(() => {
    if (!actor || registeredUsers.length === 0) return;
    const fetchUserIds = async () => {
      setLoadingUserIds(true);
      try {
        const { Principal } = await import("@icp-sdk/core/principal");
        const entries = await Promise.all(
          registeredUsers.map(async (u) => {
            try {
              const uid = await actor.getUserIdForPrincipal(
                Principal.fromText(u.principal),
              );
              return [u.principal, uid] as [string, string];
            } catch {
              return [u.principal, ""] as [string, string];
            }
          }),
        );
        setUserIds(Object.fromEntries(entries));
      } finally {
        setLoadingUserIds(false);
      }
    };
    fetchUserIds();
  }, [actor, registeredUsers]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveProfile.mutateAsync({
      name,
      email,
      phone,
      userId: profile?.userId ?? "",
    });
    setDirty(false);
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPrincipal.trim()) return;
    const roleObj = newRole === "admin" ? UserRole.admin : UserRole.user;
    await addUser.mutateAsync({
      principalStr: newPrincipal.trim(),
      role: roleObj,
    });
    setNewPrincipal("");
  };

  const handleChangeRole = async (principalStr: string, newRoleStr: string) => {
    const roleObj = newRoleStr === "admin" ? UserRole.admin : UserRole.user;
    await addUser.mutateAsync({ principalStr, role: roleObj });
  };

  const handleRemove = async (principalStr: string) => {
    await removeUser.mutateAsync(principalStr);
  };

  const startEditUserId = (principalStr: string) => {
    setEditingUserId(principalStr);
    setEditUserIdValue(userIds[principalStr] ?? "");
  };

  const cancelEditUserId = () => {
    setEditingUserId(null);
    setEditUserIdValue("");
  };

  const saveEditUserId = async (principalStr: string) => {
    await setUserId.mutateAsync({
      principalStr,
      userId: editUserIdValue.trim(),
    });
    setUserIds((prev) => ({ ...prev, [principalStr]: editUserIdValue.trim() }));
    setEditingUserId(null);
    setEditUserIdValue("");
  };

  const principal = identity?.getPrincipal().toString();

  return (
    <div className="space-y-6 max-w-4xl" data-ocid="users.page">
      <div>
        <h2 className="text-white font-bold text-xl">User Management</h2>
        <p className="text-muted-foreground text-sm mt-0.5">
          {isAdmin
            ? "Manage user access and your profile"
            : "Manage your profile"}
        </p>
      </div>

      {/* Admin: User Management Panel */}
      {isAdmin && (
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-white text-base flex items-center gap-2">
              <ShieldCheck size={16} className="text-audi-red" />
              Access Control
              <Badge
                variant="outline"
                className="ml-1 text-xs border-yellow-500/50 text-yellow-400"
              >
                Admin
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Add user form */}
            <form
              onSubmit={handleAddUser}
              className="flex flex-col sm:flex-row gap-3"
            >
              <div className="flex-1">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider block mb-1.5">
                  Principal ID
                </Label>
                <Input
                  data-ocid="users.add_principal.input"
                  value={newPrincipal}
                  onChange={(e) => setNewPrincipal(e.target.value)}
                  placeholder="e.g. aaaaa-aa or full principal text"
                  className="bg-secondary border-border text-white placeholder:text-muted-foreground font-mono text-xs"
                />
              </div>
              <div className="w-36">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider block mb-1.5">
                  Role
                </Label>
                <Select
                  value={newRole}
                  onValueChange={(v) => setNewRole(v as "admin" | "user")}
                >
                  <SelectTrigger className="bg-secondary border-border text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-audi-panel border-border">
                    <SelectItem
                      value="admin"
                      className="text-white focus:bg-white/10"
                    >
                      Admin
                    </SelectItem>
                    <SelectItem
                      value="user"
                      className="text-white focus:bg-white/10"
                    >
                      User
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end">
                <Button
                  type="submit"
                  data-ocid="users.add_user.button"
                  disabled={addUser.isPending || !newPrincipal.trim()}
                  className="bg-audi-red hover:bg-audi-red/90 text-white gap-2"
                >
                  {addUser.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <UserPlus size={15} />
                  )}
                  Grant Access
                </Button>
              </div>
            </form>

            {/* Registered users table */}
            <div>
              <p className="text-muted-foreground text-xs uppercase tracking-wider mb-2">
                Registered Users ({registeredUsers.length})
              </p>
              {loadingUsers ? (
                <div className="flex items-center gap-2 py-4">
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  <span className="text-muted-foreground text-sm">
                    Loading users...
                  </span>
                </div>
              ) : registeredUsers.length === 0 ? (
                <p className="text-muted-foreground text-sm py-3">
                  No users registered yet.
                </p>
              ) : (
                <div className="rounded-md border border-border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-border hover:bg-transparent">
                        <TableHead className="text-muted-foreground text-xs">
                          Principal ID
                        </TableHead>
                        <TableHead className="text-muted-foreground text-xs">
                          User ID
                        </TableHead>
                        <TableHead className="text-muted-foreground text-xs">
                          Role
                        </TableHead>
                        <TableHead className="text-muted-foreground text-xs text-right">
                          Actions
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {registeredUsers.map((u, idx) => (
                        <TableRow
                          key={u.principal}
                          className="border-border hover:bg-white/5"
                          data-ocid={`users.item.${idx + 1}`}
                        >
                          <TableCell className="font-mono text-xs text-white/80 max-w-[180px] truncate">
                            {u.principal === principal ? (
                              <span className="flex items-center gap-1.5">
                                <span className="truncate">{u.principal}</span>
                                <Badge
                                  variant="outline"
                                  className="text-[10px] border-audi-red/50 text-audi-red shrink-0"
                                >
                                  You
                                </Badge>
                              </span>
                            ) : (
                              u.principal
                            )}
                          </TableCell>
                          <TableCell className="min-w-[160px]">
                            {editingUserId === u.principal ? (
                              <div className="flex items-center gap-1.5">
                                <Input
                                  autoFocus
                                  value={editUserIdValue}
                                  onChange={(e) =>
                                    setEditUserIdValue(e.target.value)
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter")
                                      saveEditUserId(u.principal);
                                    if (e.key === "Escape") cancelEditUserId();
                                  }}
                                  placeholder="e.g. USR-001"
                                  className="h-7 text-xs bg-secondary border-border text-white placeholder:text-muted-foreground w-28"
                                  data-ocid="users.userid.input"
                                />
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7 text-green-400 hover:bg-green-500/10 hover:text-green-300"
                                  onClick={() => saveEditUserId(u.principal)}
                                  disabled={setUserId.isPending}
                                  data-ocid="users.userid.save_button"
                                >
                                  {setUserId.isPending ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <Check size={13} />
                                  )}
                                </Button>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-7 w-7 text-muted-foreground hover:text-white hover:bg-white/10"
                                  onClick={cancelEditUserId}
                                  data-ocid="users.userid.cancel_button"
                                >
                                  <X size={13} />
                                </Button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5 group">
                                {loadingUserIds ? (
                                  <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />
                                ) : userIds[u.principal] ? (
                                  <span className="text-xs font-mono text-white/80">
                                    {userIds[u.principal]}
                                  </span>
                                ) : (
                                  <span className="text-xs text-muted-foreground italic">
                                    Not set
                                  </span>
                                )}
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-6 w-6 text-muted-foreground hover:text-white hover:bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={() => startEditUserId(u.principal)}
                                  data-ocid="users.userid.edit_button"
                                >
                                  <Pencil size={11} />
                                </Button>
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <Select
                              value={getRoleLabel(u.role).toLowerCase()}
                              onValueChange={(v) =>
                                handleChangeRole(u.principal, v)
                              }
                              disabled={u.principal === principal}
                            >
                              <SelectTrigger className="bg-transparent border-0 p-0 h-auto w-auto focus:ring-0">
                                <Badge
                                  variant="outline"
                                  className={`text-xs ${getRoleBadgeClass(u.role)} cursor-pointer`}
                                >
                                  {getRoleLabel(u.role)}
                                </Badge>
                              </SelectTrigger>
                              <SelectContent className="bg-audi-panel border-border">
                                <SelectItem
                                  value="admin"
                                  className="text-white focus:bg-white/10"
                                >
                                  Admin
                                </SelectItem>
                                <SelectItem
                                  value="user"
                                  className="text-white focus:bg-white/10"
                                >
                                  User
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell className="text-right">
                            {u.principal !== principal && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground hover:text-red-400 hover:bg-red-500/10"
                                onClick={() => handleRemove(u.principal)}
                                disabled={removeUser.isPending}
                                data-ocid="users.remove_user.button"
                              >
                                <Trash2 size={13} />
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Current user profile */}
      <Card className="bg-card border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-white text-base flex items-center gap-2">
            <User size={16} />
            My Profile
            <Badge
              variant="outline"
              className={`ml-2 text-xs ${
                isAdmin
                  ? "border-yellow-500/50 text-yellow-400"
                  : "border-border text-muted-foreground"
              }`}
            >
              {isAdmin ? "Admin" : "User"}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {principal && (
            <div className="mb-4 px-3 py-2 bg-secondary rounded-md">
              <p className="text-xs text-muted-foreground mb-0.5">
                Principal ID
              </p>
              <p className="text-xs font-mono text-white break-all">
                {principal}
              </p>
            </div>
          )}
          {profile?.userId && (
            <div className="mb-4 px-3 py-2 bg-secondary rounded-md">
              <p className="text-xs text-muted-foreground mb-0.5">User ID</p>
              <p className="text-xs font-mono text-white">{profile.userId}</p>
            </div>
          )}
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider">
                  Display Name
                </Label>
                <Input
                  data-ocid="users.name.input"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setDirty(true);
                  }}
                  placeholder="Your name"
                  className="bg-secondary border-border text-white placeholder:text-muted-foreground"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider">
                  Email
                </Label>
                <Input
                  data-ocid="users.email.input"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setDirty(true);
                  }}
                  placeholder="your@email.com"
                  className="bg-secondary border-border text-white placeholder:text-muted-foreground"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-muted-foreground text-xs uppercase tracking-wider">
                  Phone
                </Label>
                <Input
                  data-ocid="users.phone.input"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    setDirty(true);
                  }}
                  placeholder="+27 11 000 0000"
                  className="bg-secondary border-border text-white placeholder:text-muted-foreground"
                />
              </div>
            </div>
            <Button
              type="submit"
              data-ocid="users.save_profile.button"
              disabled={saveProfile.isPending || !dirty}
              className="bg-audi-red hover:bg-audi-red/90 text-white disabled:opacity-50"
            >
              {saveProfile.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Save Profile"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Role reference */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Shield size={15} className="text-muted-foreground" />
          <h3 className="text-white font-medium text-sm">
            Role Permissions Reference
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-card border border-border rounded-md p-4 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck size={20} className="text-yellow-400" />
              <span className="text-white font-medium text-sm">Admin</span>
            </div>
            <ul className="space-y-1.5">
              {[
                "Full system access",
                "Create/edit/delete users",
                "Manage all dealers & vehicles",
                "Book & manage all test drives",
                "Download data exports",
                "View dashboard & summary",
              ].map((p) => (
                <li
                  key={p}
                  className="text-muted-foreground text-xs flex items-start gap-1.5"
                >
                  <span className="text-audi-red mt-0.5">·</span>
                  {p}
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-card border border-border rounded-md p-4 space-y-3">
            <div className="flex items-center gap-2">
              <User size={20} className="text-muted-foreground" />
              <span className="text-white font-medium text-sm">User</span>
            </div>
            <ul className="space-y-1.5">
              {[
                "Book test drives",
                "View & edit own bookings",
                "View dashboard & summary",
              ].map((p) => (
                <li
                  key={p}
                  className="text-muted-foreground text-xs flex items-start gap-1.5"
                >
                  <span className="text-audi-red mt-0.5">·</span>
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
