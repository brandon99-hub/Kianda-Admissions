import React, { forwardRef, useImperativeHandle } from 'react';
import { useEditor, EditorContent, Node, Extension, mergeAttributes, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Plugin } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import type { Node as PMNode } from '@tiptap/pm/model';
import {
  Bold, Italic, Underline, List, ListOrdered, Link2, Link2Off, Heading3, Undo2, Redo2, SquareStack, Minus,
} from 'lucide-react';

/** `<div class="info-card">` — the highlighted box used in the school's emails. */
const InfoCard = Node.create({
  name: 'infoCard',
  group: 'block',
  content: 'block+',
  defining: true,
  parseHTML() {
    return [{ tag: 'div.info-card' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { class: 'info-card' }), 0];
  },
});

const PLACEHOLDER_RE = /\{\{\s*[a-zA-Z0-9_]+\s*\}\}/g;

const buildPlaceholderDecorations = (doc: PMNode) => {
  const decorations: Decoration[] = [];
  doc.descendants((node, pos) => {
    if (!node.isText || !node.text) return;
    for (const match of node.text.matchAll(PLACEHOLDER_RE)) {
      const from = pos + (match.index ?? 0);
      decorations.push(Decoration.inline(from, from + match[0].length, { class: 'email-placeholder' }));
    }
  });
  return DecorationSet.create(doc, decorations);
};

/** Visually highlights {{placeholders}} so admins can see what gets filled in. */
const PlaceholderHighlight = Extension.create({
  name: 'placeholderHighlight',
  addProseMirrorPlugins() {
    return [
      new Plugin({
        state: {
          init: (_, { doc }) => buildPlaceholderDecorations(doc),
          apply: (tr, old) => (tr.docChanged ? buildPlaceholderDecorations(tr.doc) : old),
        },
        props: {
          decorations(state) {
            return this.getState(state);
          },
        },
      }),
    ];
  },
});

export interface RichTextEditorHandle {
  insertText: (text: string) => void;
}

interface Props {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

function ToolbarButton({ onClick, active, disabled, title, children }: {
  onClick: () => void; active?: boolean; disabled?: boolean; title: string; children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onMouseDown={e => e.preventDefault()}
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={title}
      aria-pressed={active}
      className={`p-2 rounded-lg transition-all cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
        active ? 'bg-secondary text-primary shadow-sm' : 'text-primary/70 hover:bg-surface-container-low hover:text-primary'
      }`}
    >
      {children}
    </button>
  );
}

const Divider = () => <span className="w-px h-6 bg-outline-variant/20 mx-1" />;

function Toolbar({ editor }: { editor: Editor }) {
  const setLink = () => {
    const previous = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt('Link URL (https://…, mailto:…, or tel:…)', previous || 'https://');
    if (url === null) return;
    if (url.trim() === '' || url.trim() === 'https://') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
  };

  return (
    <div className="flex flex-wrap items-center gap-0.5 px-2 py-1.5 border-b border-outline-variant/15 bg-surface-container-lowest/60 rounded-t-2xl">
      <ToolbarButton title="Bold" active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={16} /></ToolbarButton>
      <ToolbarButton title="Italic" active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={16} /></ToolbarButton>
      <ToolbarButton title="Underline" active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}><Underline size={16} /></ToolbarButton>
      <Divider />
      <ToolbarButton title="Heading" active={editor.isActive('heading', { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}><Heading3 size={16} /></ToolbarButton>
      <ToolbarButton title="Bulleted list" active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}><List size={16} /></ToolbarButton>
      <ToolbarButton title="Numbered list" active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered size={16} /></ToolbarButton>
      <ToolbarButton title="Highlighted info box" active={editor.isActive('infoCard')} onClick={() => editor.chain().focus().toggleWrap('infoCard').run()}><SquareStack size={16} /></ToolbarButton>
      <ToolbarButton title="Divider line" onClick={() => editor.chain().focus().setHorizontalRule().run()}><Minus size={16} /></ToolbarButton>
      <Divider />
      <ToolbarButton title="Add / edit link" active={editor.isActive('link')} onClick={setLink}><Link2 size={16} /></ToolbarButton>
      <ToolbarButton title="Remove link" disabled={!editor.isActive('link')} onClick={() => editor.chain().focus().extendMarkRange('link').unsetLink().run()}><Link2Off size={16} /></ToolbarButton>
      <Divider />
      <ToolbarButton title="Undo" disabled={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()}><Undo2 size={16} /></ToolbarButton>
      <ToolbarButton title="Redo" disabled={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()}><Redo2 size={16} /></ToolbarButton>
    </div>
  );
}

/**
 * Rich-text editor for email bodies. Remount it (change `key`) to load different content.
 */
const RichTextEditor = forwardRef<RichTextEditorHandle, Props>(function RichTextEditor({ value, onChange }, ref) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [3] },
        code: false,
        codeBlock: false,
        strike: false,
        link: { openOnClick: false, autolink: true, protocols: ['mailto', 'tel'] },
      }),
      InfoCard,
      PlaceholderHighlight,
    ],
    content: value,
    shouldRerenderOnTransaction: true,
    editorProps: {
      attributes: { class: 'email-editor-content focus:outline-none min-h-[320px] px-6 py-5' },
    },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });

  useImperativeHandle(ref, () => ({
    insertText: (text: string) => {
      editor?.chain().focus().insertContent(text).run();
    },
  }), [editor]);

  if (!editor) return null;

  return (
    <div className="bg-white rounded-2xl border border-outline-variant/20 shadow-sm focus-within:border-secondary focus-within:shadow-md transition-all">
      <Toolbar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  );
});

export default RichTextEditor;
