import React, { useState } from "react";
import {
  Avatar,
  Button,
  Card,
  CardHeader,
  makeStyles,
  shorthands,
  Text,
  tokens,
  Dialog,
  DialogTrigger,
  DialogSurface,
  DialogTitle,
  DialogContent,
  DialogBody,
  DialogActions,
  ProgressBar,
} from "@fluentui/react-components";
import { useDiscordForum } from "@/lib/hooks/useDiscordForum";
import { useAuth } from "@clerk/nextjs";
import GlobalMarkdown from "@/components/markdown";
import { SiDiscord } from "@icons-pack/react-simple-icons";
import {
  DismissRegular,
  ArrowJoinRegular,
  SendRegular,
} from "@fluentui/react-icons";

const useStyles = makeStyles({
  messageContainer: {
    display: "flex",
    flexDirection: "column",
    gap: tokens.spacingVerticalM,
  },
  messageCard: {
    ...shorthands.overflow("hidden"),
  },
  messageContent: {
    padding: tokens.spacingHorizontalM,
    "& p": {
      margin: 0,
      whiteSpace: "pre-wrap",
      wordBreak: "break-word",
    },
    "& a": {
      color: tokens.colorBrandBackground,
      textDecoration: "none",
      "&:hover": {
        textDecoration: "underline",
      },
    },
  },
  replyButton: {
    marginTop: tokens.spacingVerticalM,
    backgroundColor: tokens.colorBrandBackground,
    color: tokens.colorNeutralForegroundOnBrand,
    "&:hover": {
      backgroundColor: tokens.colorBrandBackgroundHover,
    },
  },
  dialogButton: {
    minWidth: "120px", // Adjust this value as needed
    whiteSpace: "nowrap",
  },
});

interface ForumMessagesProps {
  postId: string;
}

export default function ForumMessages({ postId }: ForumMessagesProps) {
  const classes = useStyles();
  const { messages, loading, error, discordUrl, startDiscussion } =
    useDiscordForum(postId);
  const { isSignedIn } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleJoinDiscord = () => {
    window.open("https://discord.gg/8EVWtctVEk", "_blank");
  };

  const handleReplyClick = () => {
    if (discordUrl) {
      window.open(discordUrl, "_blank");
    }
    setIsDialogOpen(false);
  };

  if (loading) {
    return (
      <Card className="mb-8 !rounded-2xl !p-5 sm:!p-6" appearance={"filled-alternative"} size="large">
        <h2 className="text-lg font-semibold text-white">Discussion</h2>
        <Text className="mb-4">Loading forum messages</Text>
        <ProgressBar />
      </Card>
    );
  }

  if (error)
    return (
      <Card
        className="mb-8 !rounded-2xl !p-5 sm:!p-6"
        appearance={"filled-alternative"}
        size="large"
      >
        <h2 className="text-lg font-semibold text-white">Discussion</h2>
        <Text>Error loading forum messages: {error.message}</Text>
      </Card>
    );

  if (!messages || messages.length === 0)
    return (
      <Card
        className="mb-8 !rounded-2xl !p-5 sm:!p-6"
        appearance={"filled-alternative"}
        size="large"
      >
        <h2 className="mb-2 text-lg font-semibold text-white">Discussion</h2>
        {discordUrl ? (
          <Text>No forum messages yet.</Text>
        ) : (
          <>
            <Text className="block mb-4">
              This app doesn&apos;t have a discussion thread yet.
            </Text>
            {isSignedIn ? (
              <Button
                appearance="primary"
                disabled={startDiscussion.isPending}
                onClick={() => startDiscussion.mutate()}
              >
                {startDiscussion.isPending
                  ? "Starting discussion…"
                  : "Start the discussion"}
              </Button>
            ) : (
              <Text>Sign in to start one.</Text>
            )}
            {startDiscussion.isError && (
              <Text className="block mt-2 text-red-500 break-words">
                {startDiscussion.error.message}
              </Text>
            )}
          </>
        )}
      </Card>
    );

  return (
    <Card
      className="mb-8 !rounded-2xl !p-5 sm:!p-6"
      appearance={"filled-alternative"}
      size="large"
    >
      <div className="absolute top-0 left-0 right-0 h-24 bg-gradient-to-b from-blue-500/20 to-transparent opacity-70 blur-xl pointer-events-none"></div>
      <h2 className="text-lg font-semibold text-white">Discussion</h2>
      <div className={classes.messageContainer}>
        {messages.map((message) => (
          <Card key={message.id} className={classes.messageCard}>
            <CardHeader
              image={
                <Avatar
                  image={{ src: message.author.avatar_url ?? undefined }}
                  name={message.author.username}
                  size={32}
                />
              }
              header={<Text weight="semibold">{message.author.username}</Text>}
              description={
                <Text size={200}>
                  {new Date(message.timestamp).toLocaleString()}
                </Text>
              }
            />
            <div className={classes.messageContent}>
              {/* Discord sends real newlines; remark-breaks renders them as <br>. */}
              <GlobalMarkdown>{message.content}</GlobalMarkdown>
            </div>
          </Card>
        ))}
        {discordUrl && (
          <Dialog
            open={isDialogOpen}
            onOpenChange={(_, data) => setIsDialogOpen(data.open)}
          >
            <DialogTrigger disableButtonEnhancement>
              <Button className={classes.replyButton} icon={<SiDiscord />}>
                Join and reply on Discord
              </Button>
            </DialogTrigger>
            <DialogSurface>
              <DialogBody>
                <DialogTitle>Join Discord</DialogTitle>
                <DialogContent>
                  To reply to this thread, you need to join our Discord server
                  first. Would you like to join now?
                </DialogContent>
                <DialogActions
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: "8px",
                  }}
                >
                  <DialogTrigger disableButtonEnhancement>
                    <Button
                      appearance="secondary"
                      className={classes.dialogButton}
                      icon={<DismissRegular />}
                    >
                      Cancel
                    </Button>
                  </DialogTrigger>
                  <Button
                    appearance="primary"
                    className={classes.dialogButton}
                    onClick={handleJoinDiscord}
                    icon={<ArrowJoinRegular />}
                  >
                    Join Discord
                  </Button>
                  <Button
                    appearance="primary"
                    className={classes.dialogButton}
                    onClick={handleReplyClick}
                    icon={<SendRegular />}
                  >
                    Reply on Discord
                  </Button>
                </DialogActions>
              </DialogBody>
            </DialogSurface>
          </Dialog>
        )}
      </div>
    </Card>
  );
}
