"use client";

import { MessageCircle, Send } from "lucide-react";
import { useState } from "react";

export type PublicProjectComment = {
  id: string;
  authorName: string;
  content: string;
  createdAt: string;
};

export function ProjectComments({ projectId, initialComments }: { projectId: string; initialComments: PublicProjectComment[] }) {
  const [comments, setComments] = useState(initialComments);
  const [authorName, setAuthorName] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [isPosting, setIsPosting] = useState(false);

  async function postComment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsPosting(true);
    try {
      const response = await fetch(`/api/projects/${projectId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ authorName, content }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Your comment could not be posted.");
      setComments((current) => [{ id: result.comment.id, authorName: authorName.trim(), content: content.trim(), createdAt: new Date().toISOString() }, ...current]);
      setAuthorName("");
      setContent("");
    } catch (postError) {
      setError(postError instanceof Error ? postError.message : "Your comment could not be posted.");
    } finally {
      setIsPosting(false);
    }
  }

  return (
    <section className="project-comments-panel" id="comments">
      <div className="project-detail-section-head"><div><span className="project-detail-kicker">JOIN THE CONVERSATION</span><h2>Notes from the community</h2></div><span className="project-comment-count"><MessageCircle size={13} /> {comments.length}</span></div>
      <form className="project-comment-form" onSubmit={postComment}>
        <div className="project-comment-fields"><label><span>Your name</span><input value={authorName} onChange={(event) => setAuthorName(event.target.value)} maxLength={80} placeholder="How should we call you?" required /></label><label><span>Your comment</span><textarea value={content} onChange={(event) => setContent(event.target.value)} maxLength={1000} minLength={2} placeholder="Leave an encouraging note or ask a question…" required /></label></div>
        {error && <p className="project-comment-error" role="alert">{error}</p>}
        <div className="project-comment-submit-row"><small>No account needed. Keep it kind.</small><button type="submit" disabled={isPosting}><Send size={13} />{isPosting ? "Posting…" : "Post comment"}</button></div>
      </form>
      {comments.length ? <ul className="project-comment-list">{comments.map((comment) => <li key={comment.id}><span className="project-comment-avatar">{comment.authorName.slice(0, 1).toUpperCase()}</span><div><div className="project-comment-byline"><strong>{comment.authorName}</strong><time>{new Date(comment.createdAt).toLocaleDateString("en", { month: "short", day: "numeric" })}</time></div><p>{comment.content}</p></div></li>)}</ul> : <div className="project-comment-empty">Be the first to leave a note for this creator.</div>}
    </section>
  );
}
