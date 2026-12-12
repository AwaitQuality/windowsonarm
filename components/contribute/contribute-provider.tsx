"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import dynamic from "next/dynamic";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Spinner,
} from "@fluentui/react-components";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@clerk/nextjs";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AddCircleRegular,
  PeopleCommunityRegular,
  PersonRegular,
} from "@fluentui/react-icons";

import { aqApi } from "@/lib/http/client";
import { CreatePostInput, createPostSchema } from "@/lib/schemas/post";
import { useFileUpload } from "@/lib/hooks/useFileUpload";
import { useToast } from "@/lib/hooks/useToast";
import { useInfoQuery } from "@/lib/hooks/usePosts";
import { absoluteUrl, signInHref } from "@/lib/auth-links";

/**
 * The form body is only ever seen after a click, so it is fetched on first
 * open rather than shipping with every page.
 */
const ContributeForm = dynamic(
  () => import("@/components/contribute/ContributeForm"),
  {
    ssr: false,
    loading: () => <FormLoading />,
  },
);

const FormLoading = () => (
  <div className="flex justify-center py-12">
    <Spinner label="Loading form..." />
  </div>
);

/** Query parameter that reopens the dialog after the sign-in round trip. */
const OPEN_PARAM = "add";

interface ContributeContextValue {
  /** Opens the "Add an app" flow (or its sign-in explainer when signed out). */
  openAddApp: () => void;
}

const ContributeContext = createContext<ContributeContextValue | null>(null);

export const useContribute = (): ContributeContextValue => {
  const value = useContext(ContributeContext);
  if (!value) {
    throw new Error("useContribute must be used inside <ContributeProvider>");
  }
  return value;
};

const STEPS = [
  {
    icon: PersonRegular,
    title: "Sign in",
    text: "A free account keeps the list spam-free. It takes a few seconds.",
  },
  {
    icon: AddCircleRegular,
    title: "Tell us about the app",
    text: "Name, category and how it runs on ARM. You need to know its status to add it.",
  },
  {
    icon: PeopleCommunityRegular,
    title: "It goes live right away",
    text: "Your app is listed straight away. Other ARM users can vote to correct the status if they see something different.",
  },
];

/** Shown to signed-out visitors instead of bouncing them straight to a login wall. */
function SignInExplainer({ onClose }: { onClose: () => void }) {
  const returnTo = absoluteUrl(`/?${OPEN_PARAM}=1`);

  return (
    <DialogBody>
      <DialogTitle>Add an app to the list</DialogTitle>
      <DialogContent>
        <p className="mt-1 text-sm fg3">
          Missing an app or game? Adding it takes about a minute and helps
          everyone with a Windows on ARM device.
        </p>
        <ol className="mt-5 space-y-4">
          {STEPS.map(({ icon: Icon, title, text }, index) => (
            <li key={title} className="flex gap-3">
              <span className="fg-brand grid h-9 w-9 shrink-0 place-items-center rounded-full"
                style={{ backgroundColor: "var(--colorBrandBackground2)" }}>
                <Icon fontSize={20} />
              </span>
              <div>
                <p className="text-sm font-semibold fg1">
                  {index + 1}. {title}
                </p>
                <p className="text-sm fg3">{text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Not now
          </button>
          <a href={signInHref(returnTo)} className="btn btn-primary">
            Sign in to continue
          </a>
        </div>
      </DialogContent>
    </DialogBody>
  );
}

/**
 * Owns the single "Add an app" dialog so any button on any page — the header,
 * the hero, an empty search result — opens the same flow.
 */
export function ContributeProvider({ children }: { children: React.ReactNode }) {
  const { userId, sessionId, isSignedIn } = useAuth();
  const [open, setOpen] = useState(false);
  const { notify } = useToast();
  const { selectedFile, setSelectedFile, upload } = useFileUpload();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Shares the cache entry the homepage seeds from the server, and is only
  // requested at all once someone opens the dialog.
  const {
    data: info,
    isError: infoIsError,
    refetch: refetchInfo,
  } = useInfoQuery(null, undefined, { enabled: open });

  const form = useForm<CreatePostInput>({
    resolver: zodResolver(createPostSchema),
  });

  const openAddApp = useCallback(() => setOpen(true), []);

  // Coming back from sign-in with ?add=1: reopen the dialog, then drop the
  // parameter so a refresh or a shared link does not pop it open again.
  const wantsOpen = searchParams.get(OPEN_PARAM) === "1";
  useEffect(() => {
    if (!wantsOpen) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot sync from the URL
    setOpen(true);
    const params = new URLSearchParams(searchParams.toString());
    params.delete(OPEN_PARAM);
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [wantsOpen, searchParams, pathname, router]);

  const onSubmit = async (values: CreatePostInput) => {
    try {
      // The icon is optional, so a failed upload must not throw away the rest
      // of the submission: post without it and say so.
      let iconUploadError: string | null = null;

      if (selectedFile) {
        try {
          values.icon_url = (await upload()) ?? values.icon_url;
        } catch (error) {
          iconUploadError = (error as Error).message;
        }
      }

      const response = await aqApi.post<{ id: string }>("/api/v1/posts", values);

      if (!response.success) {
        notify("Couldn't add the app", response.error, "error");
        return;
      }

      form.reset();
      setSelectedFile(null);
      notify(
        "Thanks for contributing!",
        "Your app is now live on the list with the status you picked.",
        "success",
      );
      if (iconUploadError) {
        notify(
          "Icon was not uploaded",
          `Your app was added without its icon: ${iconUploadError}`,
          "warning",
        );
      }
      setOpen(false);

      router.push(`/${response.data.id}`);
    } catch (error) {
      notify("Couldn't add the app", (error as Error).message, "error");
    }
  };

  const onError = () => {
    notify(
      "Some fields need attention",
      "Check the highlighted fields and try again.",
      "error",
    );
  };

  const value = useMemo(() => ({ openAddApp }), [openAddApp]);

  return (
    <ContributeContext.Provider value={value}>
      {children}
      <Dialog open={open} onOpenChange={(_, data) => setOpen(data.open)}>
        <DialogSurface className="!max-h-[calc(100dvh-2rem)] !overflow-y-auto">
          {open &&
            (isSignedIn ? (
              info ? (
                <ContributeForm
                  form={form}
                  info={info}
                  onSubmit={onSubmit}
                  onError={onError}
                  onFileSelect={setSelectedFile}
                  submitDisabled={
                    form.formState.isSubmitting || !userId || !sessionId
                  }
                />
              ) : infoIsError ? (
                <div className="flex flex-col items-center gap-3 py-10 text-center">
                  <p className="text-sm fg2">
                    The form couldn&apos;t load. Check your connection and try
                    again.
                  </p>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => refetchInfo()}
                  >
                    Retry
                  </button>
                </div>
              ) : (
                <FormLoading />
              )
            ) : (
              <SignInExplainer onClose={() => setOpen(false)} />
            ))}
        </DialogSurface>
      </Dialog>
    </ContributeContext.Provider>
  );
}

