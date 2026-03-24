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
import { Badge } from "@/components/ui/badge";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Car,
  Loader2,
  Pencil,
  Plus,
  ToggleLeft,
  ToggleRight,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import {
  useCreateVehicle,
  useDealers,
  useDeleteVehicle,
  useUpdateVehicle,
  useVehicles,
} from "../hooks/useData";
import type { Vehicle } from "../types";

export default function Vehicles() {
  const { data: vehicles = [], isLoading } = useVehicles();
  const { data: dealers = [] } = useDealers();
  const createVehicle = useCreateVehicle();
  const updateVehicle = useUpdateVehicle();
  const deleteVehicle = useDeleteVehicle();

  const [filterDealer, setFilterDealer] = useState("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editVehicle, setEditVehicle] = useState<Vehicle | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null);
  const [modelName, setModelName] = useState("");
  const [color, setColor] = useState("");
  const [dealerId, setDealerId] = useState("");

  const filteredVehicles = vehicles.filter(
    (v) => filterDealer === "all" || v.dealerId === filterDealer,
  );

  const getDealerName = (id: string) =>
    dealers.find((d) => d.id === id)?.name ?? "—";

  const openAdd = () => {
    setEditVehicle(null);
    setModelName("");
    setColor("");
    setDealerId("");
    setFormOpen(true);
  };

  const openEdit = (v: Vehicle) => {
    setEditVehicle(v);
    setModelName(v.modelName);
    setColor(v.color);
    setDealerId(v.dealerId);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editVehicle) {
      await updateVehicle.mutateAsync({
        ...editVehicle,
        modelName,
        color,
        dealerId,
      });
    } else {
      await createVehicle.mutateAsync({ modelName, color, dealerId });
    }
    setFormOpen(false);
  };

  const toggleActive = async (v: Vehicle) => {
    await updateVehicle.mutateAsync({ ...v, isActive: !v.isActive });
  };

  const isPending = createVehicle.isPending || updateVehicle.isPending;

  return (
    <div className="space-y-5" data-ocid="vehicles.page">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-white font-bold text-xl">Vehicle Lineup</h2>
          <p className="text-muted-foreground text-sm mt-0.5">
            {vehicles.filter((v) => v.isActive).length} active of{" "}
            {vehicles.length} total
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={filterDealer} onValueChange={setFilterDealer}>
            <SelectTrigger
              data-ocid="vehicles.dealer_filter.select"
              className="bg-card border-border text-white w-44"
            >
              <SelectValue placeholder="All Dealers" />
            </SelectTrigger>
            <SelectContent className="bg-audi-panel border-border">
              <SelectItem value="all" className="text-white focus:bg-white/10">
                All Dealers
              </SelectItem>
              {dealers.map((d) => (
                <SelectItem
                  key={d.id}
                  value={d.id}
                  className="text-white focus:bg-white/10"
                >
                  {d.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            data-ocid="vehicles.add_vehicle.button"
            onClick={openAdd}
            className="bg-audi-red hover:bg-audi-red/90 text-white gap-2"
          >
            <Plus size={15} />
            Add Vehicle
          </Button>
        </div>
      </div>

      <div className="bg-card border border-border rounded-md overflow-hidden">
        {isLoading ? (
          <div data-ocid="vehicles.loading_state" className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full bg-white/5" />
            ))}
          </div>
        ) : filteredVehicles.length === 0 ? (
          <div
            data-ocid="vehicles.empty_state"
            className="text-center py-16 text-muted-foreground"
          >
            <Car size={32} className="mx-auto mb-2 opacity-40" />
            <p className="text-sm">
              No vehicles found. Add your first vehicle to the lineup.
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {["Model", "Color", "Dealer", "Status", "Actions"].map((h) => (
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
              {filteredVehicles.map((v, idx) => (
                <tr
                  key={v.id}
                  data-ocid={`vehicles.vehicle.item.${idx + 1}`}
                  className="border-b border-border/50 hover:bg-white/3 transition-colors"
                >
                  <td className="px-4 py-3 text-white font-medium">
                    {v.modelName}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{v.color}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {getDealerName(v.dealerId)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant="outline"
                      className={
                        v.isActive
                          ? "bg-status-available/20 text-green-300 border-green-700"
                          : "bg-muted/20 text-muted-foreground border-border"
                      }
                    >
                      {v.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        data-ocid={`vehicles.toggle.${idx + 1}`}
                        onClick={() => toggleActive(v)}
                        className="h-7 px-2 text-muted-foreground hover:text-white"
                        title={v.isActive ? "Deactivate" : "Activate"}
                      >
                        {v.isActive ? (
                          <ToggleRight size={15} />
                        ) : (
                          <ToggleLeft size={15} />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        data-ocid={`vehicles.edit_button.${idx + 1}`}
                        onClick={() => openEdit(v)}
                        className="h-7 px-2 text-muted-foreground hover:text-white"
                      >
                        <Pencil size={13} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        data-ocid={`vehicles.delete_button.${idx + 1}`}
                        onClick={() => setDeleteTarget(v)}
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
          data-ocid="vehicles.dialog"
          className="bg-audi-panel border-border text-white"
        >
          <DialogHeader>
            <DialogTitle className="text-white">
              {editVehicle ? "Edit Vehicle" : "Add Vehicle"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">
                Model Name
              </Label>
              <Input
                data-ocid="vehicles.model_name.input"
                value={modelName}
                onChange={(e) => setModelName(e.target.value)}
                placeholder="e.g. Audi A4 2.0 TDI"
                required
                className="bg-secondary border-border text-white placeholder:text-muted-foreground"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">
                Color
              </Label>
              <Input
                data-ocid="vehicles.color.input"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="e.g. Mythos Black Metallic"
                required
                className="bg-secondary border-border text-white placeholder:text-muted-foreground"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">
                Dealer
              </Label>
              <Select value={dealerId} onValueChange={setDealerId} required>
                <SelectTrigger
                  data-ocid="vehicles.dealer.select"
                  className="bg-secondary border-border text-white"
                >
                  <SelectValue placeholder="Select dealer..." />
                </SelectTrigger>
                <SelectContent className="bg-audi-panel border-border">
                  {dealers.map((d) => (
                    <SelectItem
                      key={d.id}
                      value={d.id}
                      className="text-white focus:bg-white/10"
                    >
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                data-ocid="vehicles.cancel_button"
                onClick={() => setFormOpen(false)}
                className="border-border text-muted-foreground hover:text-white"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                data-ocid="vehicles.submit_button"
                disabled={isPending}
                className="bg-audi-red hover:bg-audi-red/90 text-white"
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : editVehicle ? (
                  "Save Changes"
                ) : (
                  "Add Vehicle"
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
          data-ocid="vehicles.delete.dialog"
          className="bg-audi-panel border-border"
        >
          <AlertDialogHeader>
            <AlertDialogTitle className="text-white">
              Delete Vehicle
            </AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              Remove{" "}
              <strong className="text-white">{deleteTarget?.modelName}</strong>{" "}
              from the lineup?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              data-ocid="vehicles.delete.cancel_button"
              className="bg-transparent border-border text-muted-foreground hover:text-white"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              data-ocid="vehicles.delete.confirm_button"
              onClick={async () => {
                if (deleteTarget)
                  await deleteVehicle.mutateAsync(deleteTarget.id);
                setDeleteTarget(null);
              }}
              className="bg-audi-red hover:bg-audi-red/90 text-white border-0"
            >
              {deleteVehicle.isPending ? (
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
