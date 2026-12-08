"use client";

import React, { useState } from "react";
import {
  Avatar,
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
} from "@fluentui/react-components";
import {
  ArrowReplyRegular,
  DeleteRegular,
  EyeRegular,
  LinkRegular,
  VoteRegular,
} from "@fluentui/react-icons";
import { FullPost } from "@/lib/types/prisma/prisma-types";
import { InfoResponse } from "@/lib/backend/response/info/InfoResponse";
import { useUser } from "@clerk/nextjs";
import dayjs from "dayjs";
import { aqApi } from "@/lib/http/client";
import { useToast } from "@/lib/hooks/useToast";
import EditPost from "@/components/post/edit-post";
import dynamic from "next/dynamic";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

const GoogleAdsense = dynamic(() => import("@/components/google-adsense"), {
  ssr: false,
});

interface AppSidebarProps {
  app: FullPost;
  info: InfoResponse;
}

export default function AppSidebar({ app, info }: AppSidebarProps) {
  const { user } = useUser();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const router = useRouter();
  const isEditable = user?.publicMetadata.role === "admin";

  const handleDelete = async () => {
    try {
      const response = await aqApi.delete(`/api/v1/posts/${app.id}`);

      if (response.success) {
        notify("Post deleted successfully");
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: ["posts"] }),
          queryClient.invalidateQueries({ queryKey: ["info"] }),
        ]);
        router.push("/");
      } else {
        notify("Error deleting post", response.error, "error");
      }
    } catch (error) {
      notify("Error deleting post", (error as Error).message, "error");
    } finally {
      setIsDeleteDialogOpen(false);
    }
  };

  const author = app.user?.username || "Anonymous";

  return (
    <div className="space-y-6">
      <section aria-labelledby="app-info-heading" className="surface p-5 sm:p-6">
        <h2 id="app-info-heading" className="text-lg font-semibold text-white">
          App information
        </h2>
        <dl className="mt-4 divide-y divide-white/[0.06] text-sm">
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-neutral-400">Developer</dt>
            <dd className="truncate text-right text-neutral-100">{app.company}</dd>
          </div>
          {app.category && (
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-neutral-400">Category</dt>
              <dd className="text-right text-neutral-100">{app.category.name}</dd>
            </div>
          )}
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-neutral-400">Last updated</dt>
            <dd className="text-right tabular-nums text-neutral-100">
              {dayjs(app.updated_at).format("MMM D, YYYY")}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-neutral-400">Added by</dt>
            <dd className="flex min-w-0 items-center gap-2 text-neutral-100">
              <Avatar
                size={24}
                aria-label={author}
                name={author}
                image={{ src: app.user?.imageUrl || undefined }}
              />
              <span className="truncate">{author}</span>
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-neutral-400">Views</dt>
            <dd className="flex items-center gap-1.5 tabular-nums text-neutral-100">
              <EyeRegular aria-hidden className="text-neutral-500" />
              {(app._count?.views || 0).toLocaleString("en-US")}
            </dd>
          </div>
        </dl>
        {app.update_description && (
          <div className="mt-4 rounded-xl bg-white/[0.04] p-3.5 text-sm">
            <p className="font-medium text-neutral-200">What changed</p>
            <p className="mt-1 text-neutral-400">{app.update_description}</p>
          </div>
        )}
      </section>

      <section aria-labelledby="app-links-heading" className="surface p-5 sm:p-6">
        <h2 id="app-links-heading" className="text-lg font-semibold text-white">
          Links & actions
        </h2>
        <div className="mt-4 flex flex-col gap-2">
          {app.app_url && (
            <a
              href={app.app_url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary w-full"
            >
              <LinkRegular fontSize={16} aria-hidden />
              Visit official website
            </a>
          )}
          {app.community_url && (
            <div>
              <a
                href={app.community_url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary w-full"
              >
                <LinkRegular fontSize={16} aria-hidden />
                Community ARM project
              </a>
              <p className="mt-1.5 text-xs leading-5 text-neutral-500">
                Not ARM-compatible by default, but the community has made it
                work.
              </p>
            </div>
          )}
          <a href="#status-vote" className="btn btn-secondary w-full">
            <VoteRegular fontSize={16} aria-hidden />
            Suggest a status change
          </a>
          <a
            href={`https://github.com/AwaitQuality/windowsonarm/issues/new?assignees=&labels=incorrect-app-info&projects=&template=application-content-change.yml&title=Content+Change+To+Application+${encodeURIComponent(app.title)}+needed.`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-ghost w-full"
          >
            <ArrowReplyRegular fontSize={16} aria-hidden />
            Report other wrong info
          </a>
          {isEditable && (
            <div className="mt-2 flex flex-col gap-2 border-t border-white/[0.06] pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Admin
              </p>
              <EditPost post={app} info={info} className="w-full" />
              <Button
                icon={<DeleteRegular />}
                onClick={() => setIsDeleteDialogOpen(true)}
                className="w-full !bg-red-600 !text-white hover:!bg-red-700"
                appearance="primary"
              >
                Delete Post
              </Button>
            </div>
          )}
        </div>
      </section>

      <div className="surface p-3">
        <div className="h-[250px] w-full">
          <GoogleAdsense className="h-full w-full" />
        </div>
      </div>

      {isEditable && (
        <Dialog
          open={isDeleteDialogOpen}
          onOpenChange={(e, data) => setIsDeleteDialogOpen(data.open)}
        >
          <DialogSurface>
            <DialogBody>
              <DialogTitle>Delete Post</DialogTitle>
              <DialogContent>
                Are you sure you want to delete this post? This action cannot be
                undone.
              </DialogContent>
              <DialogActions>
                <Button
                  appearance="secondary"
                  onClick={() => setIsDeleteDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  appearance="primary"
                  className="!bg-red-600 !text-white hover:!bg-red-700"
                  onClick={handleDelete}
                >
                  Delete
                </Button>
              </DialogActions>
            </DialogBody>
          </DialogSurface>
        </Dialog>
      )}
    </div>
  );
}
