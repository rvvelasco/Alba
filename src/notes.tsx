import { useState, useRef, useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { TaskList, TaskItem } from "@tiptap/extension-list";
import Placeholder from "@tiptap/extension-placeholder";
import DOMPurify from "dompurify";
import {
  Bold,
  Italic,
  Underline,
  Heading1,
  Heading2,
  List,
  ListOrdered,
  SquareCheck,
  Link,
  Quote,
  Minus,
  Code2,
  Pin,
  Star,
  Trash2,
  Tags,
  Check,
} from "lucide-react";
import { useApp, Icon, Head } from "./ui";
import { Fields } from "./editor";
import { type Item } from "./model";
export function NoteEditor({ item }: { item: Item }) {
  const { save, close, items, info } = useApp(),
    [v, set] = useState(item),
    current = useRef(item),
    [meta, tags] = useState(false),
    [slash, menu] = useState(false),
    [link, show] = useState(false);
  useEffect(() => {
    document.querySelector<HTMLInputElement>("dialog .titleinput")?.focus();
  }, []);
  const has = items.some((x) => x.id === v.id);
  function patch(d: Partial<Item>) {
    const next = { ...current.current, ...d };
    current.current = next;
    set(next);
    if (has || next.title.trim() || next.body)
      save({ ...next, title: next.title.trim() || "Sin título" });
  }
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        link: { openOnClick: false, defaultProtocol: "https" },
      }),
      TaskList,
      TaskItem,
      Placeholder.configure({
        placeholder: "Escribe aquí o pulsa / para ver los comandos…",
      }),
    ],
    content: DOMPurify.sanitize(item.body),
    editorProps: {
      handleKeyDown(_, e) {
        if (e.key === "/") {
          menu(true);
          return true;
        }
        if (e.key === "Escape" && slash) {
          menu(false);
          e.preventDefault();
          return true;
        }
        return false;
      },
    },
    onUpdate: ({ editor }) => patch({ body: editor.getHTML() }),
  });
  if (!editor) return null;
  const cmd = () => editor.chain().focus();
  const tools: [string, typeof Bold, () => unknown][] = [
    ["Encabezado", Heading1, () => cmd().toggleHeading({ level: 1 }).run()],
    ["Subtítulo", Heading2, () => cmd().toggleHeading({ level: 2 }).run()],
    ["Negrita", Bold, () => cmd().toggleBold().run()],
    ["Cursiva", Italic, () => cmd().toggleItalic().run()],
    ["Subrayado", Underline, () => cmd().toggleUnderline().run()],
    ["Viñetas", List, () => cmd().toggleBulletList().run()],
    ["Numeración", ListOrdered, () => cmd().toggleOrderedList().run()],
    ["Checklist", SquareCheck, () => cmd().toggleTaskList().run()],
    ["Enlace", Link, () => show(true)],
    ["Cita", Quote, () => cmd().toggleBlockquote().run()],
    ["Separador", Minus, () => cmd().setHorizontalRule().run()],
    ["Código", Code2, () => cmd().toggleCodeBlock().run()],
  ];
  return (
    <>
      <Head title="Nota">
        <Icon
          I={Pin}
          className={v.pin ? "active" : ""}
          label="Fijar"
          onClick={() => patch({ pin: !v.pin })}
        />
        <Icon
          I={Star}
          className={v.fav ? "active" : ""}
          label="Favorita"
          onClick={() => patch({ fav: !v.fav })}
        />
        <Icon
          I={Tags}
          label="Organizar"
          className={meta ? "active" : ""}
          onClick={() => tags(!meta)}
        />
        {has && (
          <Icon
            I={Trash2}
            label="Eliminar nota"
            onClick={() => {
              save({ ...v, trash: true }, "En la papelera");
              close();
            }}
          />
        )}
      </Head>
      <div className="scrollbody note">
        <input
          aria-label="Título"
          data-focus=""
          className="titleinput"
          placeholder="Sin título"
          value={v.title}
          onChange={(e) => patch({ title: e.target.value })}
        />
        {meta && (
          <div className="fields">
            <Fields v={v} patch={patch} />
          </div>
        )}
        <div className={"toolbar " + (slash ? "slash" : "")}>
          {tools.map(([s, I, f]) => (
            <button
              key={s}
              title={s}
              aria-label={s}
              onClick={() => {
                menu(false);
                f();
              }}
            >
              <I size={17} />
              {slash && s}
            </button>
          ))}
          {slash && (
            <button
              onClick={() => {
                cmd().insertContent("/").run();
                menu(false);
              }}
            >
              Insertar /
            </button>
          )}
        </div>
        {link && (
          <form
            className="flex"
            onSubmit={(e) => {
              e.preventDefault();
              const href = String(new FormData(e.currentTarget).get("url"));
              if (href) {
                if (editor.state.selection.empty)
                  cmd()
                    .insertContent({
                      type: "text",
                      text: href,
                      marks: [{ type: "link", attrs: { href } }],
                    })
                    .run();
                else cmd().setLink({ href }).run();
              } else cmd().unsetLink().run();
              show(false);
            }}
          >
            <input
              name="url"
              type="url"
              pattern="https?://.+"
              placeholder="https://"
              autoFocus
            />
            <button className="link">Aplicar</button>
          </form>
        )}
        <EditorContent editor={editor} />
        <small>{has ? "Guardado · " + info : "Guardado automático"}</small>
      </div>
      <div className="submit">
        <button className="primary" onClick={close}>
          <Check size={18} />
          Listo
        </button>
      </div>
    </>
  );
}
