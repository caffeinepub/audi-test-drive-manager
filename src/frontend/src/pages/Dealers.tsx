import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import {
  useCreateDealer,
  useDealers,
  useDeleteDealer,
  useUpdateDealer,
} from "../hooks/useData";
import type { Dealer } from "../types";

export default function Dealers() {
  const { data: dealers = [], isLoading } = useDealers();
  const createDealer = useCreateDealer();
  const updateDealer = useUpdateDealer();
  const deleteDealer = useDeleteDealer();

  const [formOpen, setFormOpen] = useState(false);
  const [editDealer, setEditDealer] = useState<Dealer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Dealer | null>(null);
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");

  const openAdd = () => {
    setEditDealer(null);
    setName("");
    setLocation("");
    setFormOpen(true);
  };

  const openEdit = (d: Dealer) => {
    setEditDealer(d);
    setName(d.name);
    setLocation(d.location);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editDealer) {
      await updateDealer.mutateAsync({ ...editDealer, name, location });
    } else {
      await createDealer.mutateAsync({ name, location });
    }
    setFormOpen(false);
  };

  const isPending = createDealer.isPending || updateDealer.isPending;

  return (
    <div className="space-y-5" data-ocid="dealers.page">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white font-bold text-xl">Dealer Locations</h2>
          <p className="text-muted-foreground text-sm mt-0.5">
            {dealers.length} location{dealers.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button
          data-ocid="dealers.add_dealer.button"
          onClick={openAdd}
          className="bg-audi-red hover:bg-audi-red/90 text-white gap-2"
        >
          <Plus size={15} />
          Add Dealer
        </Button>
      </div>

      <div className="bg-card border border-border rounded-md overflow-hidden">
        {isLoading ? (
          <div data-ocid="dealers.loading_state" className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full bg-white/5" />
            ))}
          </div>
        ) : dealers.length === 0 ? (
          <div
            data-ocid="dealers.empty_state"
            className="text-center py-16 text-muted-foreground"
          >
            <MapPin size={32} className="mx-auto mb-2 opacity-40" />
            <p className="text-sm">
              No dealers added yet. Add your first dealer location.
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {["Name", "Location", "Actions"].map((h) => (
                  <th
                    key={h}
                    className="text-left text-xs text-muted-foreground uppercase tracking-wider px-4 py-3 font-medium"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {dealers.map((d, idx) => (
                <tr
                  key={d.id}
                  data-ocid={`dealers.dealer.item.${idx + 1}`}
                  className="border-b border-border/50 hover:bg-white/3 transition-colors"
                >
                  <td className="px-4 py-3 text-white font-medium">{d.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {d.location}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        data-ocid={`dealers.edit_button.${idx + 1}`}
                        onClick={() => openEdit(d)}
                        className="h-7 px-2 text-muted-foreground hover:text-white"
                      >
                        <Pencil size={13} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        data-ocid={`dealers.delete_button.${idx + 1}`}
                        onClick={() => setDeleteTarget(d)}
                        className="h-7 px-2 text-muted-foreground hover:text-audi-red"
                      >
                        <Trash2 size={13} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={(o) => !o && setFormOpen(false)}>
        <DialogContent
          data-ocid="dealers.dialog"
          className="bg-audi-panel border-border text-white"
        >
          <DialogHeader>
            <DialogTitle className="text-white">
              {editDealer ? "Edit Dealer" : "Add Dealer Location"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">
                Dealer Name
              </Label>
              <Input
                data-ocid="dealers.name.input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Audi Centre Johannesburg"
                required
                className="bg-secondary border-border text-white placeholder:text-muted-foreground"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">
                Location
              </Label>
              <Input
                data-ocid="dealers.location.input"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. 123 Main Street, Sandton"
                required
                className="bg-secondary border-border text-white placeholder:text-muted-foreground"
              />
            </div>
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                data-ocid="dealers.cancel_button"
                onClick={() => setFormOpen(false)}
                className="border-border text-muted-foreground hover:text-white"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                data-ocid="dealers.submit_button"
                disabled={isPending}
                className="bg-audi-red hover:bg-audi-red/90 text-white"
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : editDealer ? (
                  "Save Changes"
                ) : (
                  "Add Dealer"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
      >
        <AlertDialogContent
          data-ocid="dealers.delete.dialog"
          className="bg-audi-panel border-border"
        >
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">
              Delete Dealer
            </AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              Are you sure you want to delete{" "}
              <strong className="text-white">{deleteTarget?.name}</strong>? This
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              data-ocid="dealers.delete.cancel_button"
              className="bg-transparent border-border text-muted-foreground hover:text-white"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              data-ocid="dealers.delete.confirm_button"
              onClick={async () => {
                if (deleteTarget)
                  await deleteDealer.mutateAsync(deleteTarget.id);
                setDeleteTarget(null);
              }}
              className="bg-audi-red hover:bg-audi-red/90 text-white border-0"
            >
              {deleteDealer.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
