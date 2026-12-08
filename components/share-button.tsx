import {
  Body1,
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  DialogTrigger,
  Divider,
} from "@fluentui/react-components";
import React, { useState } from "react";
import { Check, Link2, Share2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  EmailIcon,
  EmailShareButton,
  FacebookIcon,
  FacebookShareButton,
  LinkedinIcon,
  LinkedinShareButton,
  RedditIcon,
  RedditShareButton,
  TelegramIcon,
  TelegramShareButton,
  WhatsappIcon,
  WhatsappShareButton,
} from "react-share";

const SITE_URL = "https://windowsonarm.org/";

interface Props {
  className?: string;
  size?: "md" | "lg";
  /** Page to share; defaults to the homepage. */
  url?: string;
  label?: string;
}

const ShareButton = ({
  className,
  size = "lg",
  url = SITE_URL,
  label = "Share",
}: Props) => {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be unavailable (insecure context, denied permission);
      // the share buttons still work.
    }
  };

  return (
    <>
      <Dialog>
        <DialogTrigger disableButtonEnhancement>
          <button
            type="button"
            className={cn("btn btn-secondary", size === "lg" && "btn-lg", className)}
          >
            <Share2 size={size === "lg" ? 18 : 16} aria-hidden />
            {label}
          </button>
        </DialogTrigger>
        <DialogSurface>
          <DialogBody>
            <DialogTitle
              action={
                <DialogTrigger action="close" disableButtonEnhancement>
                  <Button appearance="subtle" aria-label="Close" icon={<X size={18} />} />
                </DialogTrigger>
              }
            >
              Share this page
            </DialogTitle>
            <DialogContent className={"flex gap-4 flex-col"}>
              <Body1 className={"mt-2"}>
                Know someone with a Windows on ARM device? Send them this page.
              </Body1>

              <div className="flex gap-2">
                <input
                  readOnly
                  value={url}
                  aria-label="Page link"
                  onFocus={(e) => e.currentTarget.select()}
                  className="h-9 min-w-0 flex-1 rounded-lg border border-white/10 bg-white/[0.04] px-3 text-sm text-neutral-300 outline-none focus:border-blue-400/60"
                />
                <button type="button" className="btn btn-primary" onClick={copy}>
                  {copied ? <Check size={16} aria-hidden /> : <Link2 size={16} aria-hidden />}
                  {copied ? "Copied" : "Copy link"}
                </button>
              </div>

              <Divider />

              <div className={"flex flex-wrap gap-3 justify-center pb-1"}>
                <EmailShareButton
                  url={url}
                  subject={"Want to learn which apps are ARM ready?"}
                  body={
                    "Check out this website to learn more about which apps are ARM ready!"
                  }
                >
                  <EmailIcon size={44} round />
                </EmailShareButton>

                <LinkedinShareButton
                  url={url}
                  title={"Want to learn which apps are ARM ready?"}
                  summary={
                    "Check out this website to learn more about which apps are ARM ready!"
                  }
                  source={"https://windowsonarm.org"}
                >
                  <LinkedinIcon size={44} round />
                </LinkedinShareButton>

                <TelegramShareButton
                  url={url}
                  title={
                    "Want to learn which apps are ARM ready? Check this out!"
                  }
                >
                  <TelegramIcon size={44} round />
                </TelegramShareButton>

                <RedditShareButton
                  url={url}
                  title={"Check this page to learn which apps are ARM ready!"}
                >
                  <RedditIcon size={44} round />
                </RedditShareButton>

                <WhatsappShareButton
                  url={url}
                  title={"Check this page to learn which apps are ARM ready!"}
                >
                  <WhatsappIcon size={44} round />
                </WhatsappShareButton>

                <FacebookShareButton
                  url={url}
                  hashtag={"#WindowsOnArm"}
                >
                  <FacebookIcon size={44} round />
                </FacebookShareButton>
              </div>
            </DialogContent>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </>
  );
};

export default ShareButton;
