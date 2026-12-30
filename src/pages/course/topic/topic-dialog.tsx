import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/stores/auth-store";
import { useCreateTopic, useUpdateTopic, useTopic } from "@/hooks/use-topics";
import type { CreateTopicInput, UpdateTopicInput } from "@/types/api";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

// Form validation schema
const topicSchema = z.object({
  name: z.object({
    en: z.string().min(2, "English name must be at least 2 characters"),
    ar: z.string().optional(),
    he: z.string().optional(),
  }),
  topicsPrice: z.number().min(1, "Price must be at least 1"),
  discount: z.number().max(100, "Discount must be between 0 and 100"),
});

type TopicFormData = z.infer<typeof topicSchema>;

interface TopicDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseId: string;
  topicId?: string; // If provided, we're editing; otherwise, creating
  onSuccess?: () => void;
}

export function TopicDialog({
  open,
  onOpenChange,
  courseId,
  topicId,
  onSuccess,
}: TopicDialogProps) {
  const { hasPermission } = useAuthStore();
  const [isActive, setIsActive] = useState(true);
  const isEditing = !!topicId;

  // Queries
  const { data: topicData, isLoading: isLoadingTopic } = useTopic(topicId!);

  // Mutations
  const createTopicMutation = useCreateTopic();
  const updateTopicMutation = useUpdateTopic();

  // Form setup
  const form = useForm<TopicFormData>({
    resolver: zodResolver(topicSchema),
    defaultValues: {
      name: {
        en: "",
        ar: "",
        he: "",
      },
      topicsPrice: 0,
      discount: 0,
    },
  });

  // Update form when topic data is loaded (for editing)
  useEffect(() => {
    if (isEditing && topicData?.data) {
      const topic = topicData.data;
      const name =
        typeof topic.name === "string"
          ? { en: topic.name, ar: "", he: "" }
          : topic.name;

      form.reset({
        name,
        topicsPrice: topic.topicsPrice,
        discount: topic.discount,
      });
      setIsActive(topic.isActive);
    }
  }, [topicData, form, isEditing]);

  // Reset form when dialog opens/closes
  useEffect(() => {
    if (!open) {
      form.reset({
        name: { en: "", ar: "", he: "" },
        topicsPrice: 0,
        discount: 0,
      });
      setIsActive(true);
    }
  }, [open, form]);

  const handleSubmit = async (data: TopicFormData) => {
    try {
      if (isEditing) {
        const updateData: UpdateTopicInput = {
          name: {
            en: data.name.en,
            ...(data.name.ar && data.name.ar.trim() && { ar: data.name.ar }),
            ...(data.name.he && data.name.he.trim() && { he: data.name.he }),
          },
          topicsPrice: data.topicsPrice,
          discount: data.discount,
          isActive,
        };
        await updateTopicMutation.mutateAsync({
          id: topicId!,
          data: updateData,
        });
        toast.success("Topic updated successfully");
      } else {
        const createData: CreateTopicInput = {
          name: {
            en: data.name.en,
            ...(data.name.ar && data.name.ar.trim() && { ar: data.name.ar }),
            ...(data.name.he && data.name.he.trim() && { he: data.name.he }),
          },
          topicsPrice: data.topicsPrice,
          discount: data.discount,
          courseId,
        };
        await createTopicMutation.mutateAsync(createData);
        toast.success("Topic created successfully");
      }

      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : `Failed to ${isEditing ? "update" : "create"} topic`
      );
    }
  };

  const canCreate = hasPermission("create_topics");
  const canUpdate = hasPermission("update_topics");

  if (isEditing && !canUpdate) {
    return null;
  }

  if (!isEditing && !canCreate) {
    return null;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Topic" : "Create Topic"}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Update the topic information below."
              : "Fill in the details for the new topic."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            {/* Topic Name - English */}
            <FormField
              control={form.control}
              name="name.en"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Topic Name (English) *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter topic name in English"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Topic Name - Arabic */}
            <FormField
              control={form.control}
              name="name.ar"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Topic Name (Arabic)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter topic name in Arabic"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Topic Name - Hebrew */}
            <FormField
              control={form.control}
              name="name.he"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Topic Name (Hebrew)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter topic name in Hebrew"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Price */}
            <FormField
              control={form.control}
              name="topicsPrice"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Price *</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Enter topic price"
                      {...field}
                      onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Discount */}
            <FormField
              control={form.control}
              name="discount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Discount (%)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      placeholder="Enter discount percentage"
                      {...field}
                      onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Active Status */}
            <div className="flex items-center space-x-2">
              <Switch
                id="isActive"
                checked={isActive}
                onCheckedChange={setIsActive}
              />
              <FormLabel htmlFor="isActive">Active</FormLabel>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  createTopicMutation.isPending ||
                  updateTopicMutation.isPending ||
                  (isEditing && isLoadingTopic)
                }
              >
                {createTopicMutation.isPending ||
                  updateTopicMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {isEditing ? "Updating..." : "Creating..."}
                  </>
                ) : isEditing ? (
                  "Update Topic"
                ) : (
                  "Create Topic"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
