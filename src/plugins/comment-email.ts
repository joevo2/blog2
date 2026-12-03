import { definePlugin } from "emdash";

interface CommentEmailBinding {
  send(message: { from: string; to: string; subject: string; text: string }): Promise<unknown>;
}

interface CommentEmailEnvironment {
  BLOG2_COMMENT_EMAIL_ENABLED?: string;
  BLOG2_COMMENT_EMAIL_FROM?: string;
  BLOG2_COMMENT_EMAIL_TO?: string;
  BLOG2_COMMENT_EMAIL_ADMIN_URL?: string;
  COMMENT_EMAIL?: CommentEmailBinding;
}

export function createPlugin() {
  return definePlugin({
    id: "blog2-comment-email",
    version: "1.0.0",
    capabilities: ["users:read"],
    hooks: {
      "comment:afterCreate": async ({ comment, content }) => {
        if (content.collection !== "posts" || comment.status !== "pending") return;

        const { env } = await import("cloudflare:workers");
        const {
          BLOG2_COMMENT_EMAIL_ENABLED: enabled,
          BLOG2_COMMENT_EMAIL_FROM: from,
          BLOG2_COMMENT_EMAIL_TO: to,
          BLOG2_COMMENT_EMAIL_ADMIN_URL: adminUrl,
          COMMENT_EMAIL: email,
        } = env as CommentEmailEnvironment;
        if (enabled !== "true") return;
        if (!from || !to || !adminUrl || !email) {
          throw new Error("Comment email is enabled but its addresses, admin URL, or Worker binding are missing.");
        }

        await email.send({
          from,
          to,
          subject: "New blog comment awaiting review",
          text: [
            `A comment on "${content.title ?? content.slug}" is awaiting moderation.`,
            "",
            `Review it in EmDash: ${adminUrl}`,
          ].join("\n"),
        });
      },
    },
  });
}
