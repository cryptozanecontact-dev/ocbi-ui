"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useReadContract, useWriteContract, useAccount } from "wagmi";
import { useMemo, useState } from "react";
import { OCBI_ABI, OCBI_ADDRESS } from "@/lib/ocbi";

const LANGUAGES = [
  "English","Chinese","Spanish","French","German","Japanese","Russian","Portuguese","Italian","Arabic",
  "Hindi","Korean","Turkish","Polish","Dutch","Swedish","Danish","Czech","Indonesian","Persian",
] as const;

const ROLES = [
  "CoAuthor","CorporateAuthor","Ghostwriter","Contributor","Researcher","Interviewer","Interviewee",
  "Translator","TranslationReviewer","Modernizer","Abridger","Rewriter","Editor","Compiler","Curator",
  "Coordinator","Annotator","Commentator","PrefaceWriter","PrologueWriter","IntroductionWriter",
  "AfterwordWriter","EpilogueWriter","Bibliographer","Indexer","GlossaryAuthor","AcademicAdvisor",
  "SubjectConsultant","TechnicalReviewer","Copyeditor","Proofreader","LegalReviewer","CoverDesigner",
  "Illustrator","Artist","Colorist","Photographer","Cartographer","InfographicDesigner","InteriorDesigner",
  "PrintQualityManager","Narrator","VoiceActor","VoiceDirector","AudioProducer","SoundEngineer",
  "AudioEditor","Composer","RecordingStudio","CopyrightHolder","Sponsor","Funder",
] as const;

function stringifyBigInt(x: unknown) {
  return JSON.stringify(
    x,
    (_key, value) => (typeof value === "bigint" ? value.toString() : value),
    2
  );
}

function splitCsv(s: string) {
  return s
    .split(",")
    .map((x) => x.trim())
    .filter((x) => x.length > 0);
}

export default function Page() {
  const { isConnected } = useAccount();
  const { writeContractAsync, isPending } = useWriteContract();

  // -------- READ: Book
  const [bookId, setBookId] = useState("1");
  const bookCore = useReadContract({
    abi: OCBI_ABI,
    address: OCBI_ADDRESS,
    functionName: "getBookCore",
    args: [BigInt(bookId || "0")],
    query: { enabled: Boolean(bookId) },
  });

  // -------- READ: Publisher
  const [publisherReadId, setPublisherReadId] = useState("1");
  const publisherRead = useReadContract({
    abi: OCBI_ABI,
    address: OCBI_ADDRESS,
    functionName: "getPublisher",
    args: [BigInt(publisherReadId || "0")],
    query: { enabled: Boolean(publisherReadId) },
  });

  // -------- WRITE: Publisher form
  const [pubOwner, setPubOwner] = useState("0x0000000000000000000000000000000000000000");
  const [pubName, setPubName] = useState("");
  const [pubAddr, setPubAddr] = useState("");
  const [pubEmail, setPubEmail] = useState("");
  const [pubPhone, setPubPhone] = useState("");
  const [pubWebsite, setPubWebsite] = useState("");
  const [pubDesc, setPubDesc] = useState("");
  const [lastPubTx, setLastPubTx] = useState<string>("");

  async function onRegisterPublisher() {
    const input = [
      pubOwner as `0x${string}`,
      pubName,
      pubAddr,
      pubEmail,
      pubPhone,
      pubWebsite,
      pubDesc,
    ] as const;

    const txHash = await writeContractAsync({
      abi: OCBI_ABI,
      address: OCBI_ADDRESS,
      functionName: "registerPublisher",
      args: [input],
    });

    setLastPubTx(txHash);
    alert(`TX sent: ${txHash}`);
  }

  // -------- WRITE: Book form
  const [bookOwner, setBookOwner] = useState("0x0000000000000000000000000000000000000000");
  const [publisherId, setPublisherId] = useState("0"); // 0 = none
  const [bookName, setBookName] = useState("");
  const [editionName, setEditionName] = useState("");
  const [authorsCsv, setAuthorsCsv] = useState("");
  const [languageIdx, setLanguageIdx] = useState(0); // English
  const [description, setDescription] = useState("");
  const [coverURI, setCoverURI] = useState("");
  const [pages, setPages] = useState("0");
  const [width, setWidth] = useState("0");
  const [height, setHeight] = useState("0");
  const [isbn, setIsbn] = useState("");
  const [thema, setThema] = useState<string[]>(["","","","",""]);
  const [bisac, setBisac] = useState<string[]>(["","","","",""]);
  const [contributors, setContributors] = useState<Array<{ role: number; name: string }>>([]);
  const [lastBookTx, setLastBookTx] = useState<string>("");

  const contributorsPacked = useMemo(() => {
    const aligned = contributors.filter((c) => c.name.trim().length > 0);
    return {
      roles: aligned.map((c) => c.role),
      names: aligned.map((c) => c.name.trim()),
    };
  }, [contributors]);

  async function onRegisterBook() {
    const authors = splitCsv(authorsCsv);

    const input = [
      bookOwner as `0x${string}`,
      BigInt(publisherId || "0"),
      bookName,
      editionName,
      authors,
      contributorsPacked.roles as unknown as readonly number[], // uint8[]
      contributorsPacked.names,
      languageIdx, // uint8
      description,
      coverURI,
      BigInt(pages || "0"),
      BigInt(width || "0"),
      BigInt(height || "0"),
      isbn,
      thema as any, // string[5]
      bisac as any, // string[5]
    ] as const;

    const txHash = await writeContractAsync({
      abi: OCBI_ABI,
      address: OCBI_ADDRESS,
      functionName: "registerBook",
      args: [input],
    });

    setLastBookTx(txHash);
    alert(`TX sent: ${txHash}`);
  }

  const canWritePublisher = isConnected && pubName.trim().length > 0 && !isPending;
  const canWriteBook = isConnected && bookName.trim().length > 0 && !isPending;

  return (
    <main className="min-h-screen p-6 max-w-3xl mx-auto space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">OCBI</h1>
          <p className="text-sm opacity-70">UI (Polygon mainnet)</p>
        </div>
        <ConnectButton />
      </header>

      {/* REGISTER PUBLISHER */}
      <section className="rounded-xl border p-4 space-y-3">
        <h2 className="text-lg font-medium">Registrar Publisher</h2>

        <div className="text-xs opacity-70">
          Si dejas Owner en 0x0, el contrato asigna el owner a tu wallet (msg.sender).
        </div>

        <input className="w-full border rounded p-2" placeholder="publisherOwner (0x0... = sender)"
          value={pubOwner} onChange={(e)=>setPubOwner(e.target.value)} />

        <input className="w-full border rounded p-2" placeholder="publisherName (mandatory)"
          value={pubName} onChange={(e)=>setPubName(e.target.value)} />

        <input className="w-full border rounded p-2" placeholder="publisherAddress"
          value={pubAddr} onChange={(e)=>setPubAddr(e.target.value)} />

        <div className="grid grid-cols-2 gap-2">
          <input className="border rounded p-2" placeholder="publisherEmail"
            value={pubEmail} onChange={(e)=>setPubEmail(e.target.value)} />
          <input className="border rounded p-2" placeholder="publisherPhone"
            value={pubPhone} onChange={(e)=>setPubPhone(e.target.value)} />
        </div>

        <input className="w-full border rounded p-2" placeholder="publisherWebsite"
          value={pubWebsite} onChange={(e)=>setPubWebsite(e.target.value)} />

        <textarea className="w-full border rounded p-2" placeholder="publisherDescription"
          value={pubDesc} onChange={(e)=>setPubDesc(e.target.value)} />

        <button
          className="px-4 py-2 rounded bg-black text-white disabled:opacity-50"
          disabled={!canWritePublisher}
          onClick={onRegisterPublisher}
        >
          Register Publisher
        </button>

        {lastPubTx && (
          <div className="text-xs opacity-70 break-all">Last TX: {lastPubTx}</div>
        )}
      </section>

      {/* REGISTER BOOK */}
      <section className="rounded-xl border p-4 space-y-3">
        <h2 className="text-lg font-medium">Register Libro</h2>

        <div className="text-xs opacity-70">
          bookName is mandatory. publisherID: 0 = none. Authors separated by comma.
        </div>

        <input className="w-full border rounded p-2" placeholder="bookOwner (0x0... = sender)"
          value={bookOwner} onChange={(e)=>setBookOwner(e.target.value)} />

        <div className="grid grid-cols-2 gap-2">
          <input className="border rounded p-2" placeholder="publisherID (0 = none)"
            value={publisherId} onChange={(e)=>setPublisherId(e.target.value)} />

          <select className="border rounded p-2" value={languageIdx} onChange={(e)=>setLanguageIdx(Number(e.target.value))}>
            {LANGUAGES.map((l, i) => <option key={l} value={i}>{l}</option>)}
          </select>
        </div>

        <input className="w-full border rounded p-2" placeholder="bookName (mandatory)"
          value={bookName} onChange={(e)=>setBookName(e.target.value)} />

        <input className="w-full border rounded p-2" placeholder="editionName"
          value={editionName} onChange={(e)=>setEditionName(e.target.value)} />

        <input className="w-full border rounded p-2" placeholder='authors (ej: "Author 1, Author 2")'
          value={authorsCsv} onChange={(e)=>setAuthorsCsv(e.target.value)} />

        <textarea className="w-full border rounded p-2" placeholder="bookDescription"
          value={description} onChange={(e)=>setDescription(e.target.value)} />

        <input className="w-full border rounded p-2" placeholder="bookCoverURI (ipfs:// o https://)"
          value={coverURI} onChange={(e)=>setCoverURI(e.target.value)} />

        <div className="grid grid-cols-3 gap-2">
          <input className="border rounded p-2" placeholder="pages" value={pages} onChange={(e)=>setPages(e.target.value)} />
          <input className="border rounded p-2" placeholder="width" value={width} onChange={(e)=>setWidth(e.target.value)} />
          <input className="border rounded p-2" placeholder="height" value={height} onChange={(e)=>setHeight(e.target.value)} />
        </div>

        <input className="w-full border rounded p-2" placeholder="ISBN (optional)"
          value={isbn} onChange={(e)=>setIsbn(e.target.value)} />

        <div className="space-y-2">
          <div className="text-sm font-medium">Contributors (optional)</div>

          {contributors.map((c, idx) => (
            <div key={idx} className="grid grid-cols-3 gap-2">
              <select
                className="border rounded p-2"
                value={c.role}
                onChange={(e) => {
                  const next = [...contributors];
                  next[idx] = { ...next[idx], role: Number(e.target.value) };
                  setContributors(next);
                }}
              >
                {ROLES.map((r, i) => <option key={r} value={i}>{r}</option>)}
              </select>

              <input
                className="border rounded p-2 col-span-2"
                placeholder="Name"
                value={c.name}
                onChange={(e) => {
                  const next = [...contributors];
                  next[idx] = { ...next[idx], name: e.target.value };
                  setContributors(next);
                }}
              />
            </div>
          ))}

          <div className="flex gap-2">
            <button
              className="px-3 py-1 rounded border"
              onClick={() => setContributors([...contributors, { role: 0, name: "" }])}
              type="button"
            >
              + Add contributor
            </button>

            <button
              className="px-3 py-1 rounded border disabled:opacity-50"
              disabled={contributors.length === 0}
              onClick={() => setContributors(contributors.slice(0, -1))}
              type="button"
            >
              Delete last
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-sm font-medium">THEMA Codes(5)</div>
          <div className="grid grid-cols-5 gap-2">
            {thema.map((v, i) => (
              <input
                key={i}
                className="border rounded p-2"
                value={v}
                onChange={(e) => {
                  const next = [...thema];
                  next[i] = e.target.value;
                  setThema(next);
                }}
              />
            ))}
          </div>

          <div className="text-sm font-medium">BISAC Codes(5)</div>
          <div className="grid grid-cols-5 gap-2">
            {bisac.map((v, i) => (
              <input
                key={i}
                className="border rounded p-2"
                value={v}
                onChange={(e) => {
                  const next = [...bisac];
                  next[i] = e.target.value;
                  setBisac(next);
                }}
              />
            ))}
          </div>
        </div>

        <button
          className="px-4 py-2 rounded bg-black text-white disabled:opacity-50"
          disabled={!canWriteBook}
          onClick={onRegisterBook}
        >
          Registrar Libro
        </button>

        {lastBookTx && (
          <div className="text-xs opacity-70 break-all">Last TX: {lastBookTx}</div>
        )}
      </section>

      {/* READ PUBLISHER */}
      <section className="rounded-xl border p-4 space-y-3">
        <h2 className="text-lg font-medium">Leer Publisher por ID</h2>

        <input
          className="w-full border rounded p-2"
          value={publisherReadId}
          onChange={(e) => setPublisherReadId(e.target.value)}
          placeholder="publisherID"
        />

        <pre className="text-xs bg-gray-50 border rounded p-3 overflow-auto">
          {publisherRead.isLoading
            ? "Loading..."
            : publisherRead.isError
            ? "Error: publisherID does not exist or wrong network."
            : stringifyBigInt(publisherRead.data)}
        </pre>
      </section>

      {/* READ BOOK */}
      <section className="rounded-xl border p-4 space-y-3">
        <h2 className="text-lg font-medium">Leer libro por ID</h2>

        <input
          className="w-full border rounded p-2"
          value={bookId}
          onChange={(e) => setBookId(e.target.value)}
          placeholder="bookID"
        />

        <pre className="text-xs bg-gray-50 border rounded p-3 overflow-auto">
          {bookCore.isLoading
            ? "Cargando..."
            : bookCore.isError
            ? "Error: bookID does not exist, wrong contract or network."
            : stringifyBigInt(bookCore.data)}
        </pre>
      </section>
    </main>
  );
}
