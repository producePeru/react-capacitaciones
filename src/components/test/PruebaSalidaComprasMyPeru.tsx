// @ts-nocheck
import { useEffect, useRef, useState } from "react";
import { httpRequest } from "@/services/api";
import { getFrontendUrl } from "@/utils/frontendUrl";

type PruebaSalidaComprasMyPeruProps = {
  slug?: string | null;
  numeroDni?: string;
  empresarioId?: number | string;
  date?: string;
  horarioInicio?: string;
  horarioFin?: string;
  redirectPath?: string;
  theme?: "default" | "reactiva";
  testUrl?: string;
  responsesUrl?: string;
  showResults?: boolean;
};

type TestResult = {
  nota_salida: number | null;
  total_preguntas: number;
  correctas: number;
  incorrectas: number;
  detalle_test_salida: {
    numero: number;
    pregunta: string;
    respuesta: string | null;
    respuesta_correcta: string | null;
    correcta: boolean;
  }[];
};

export default function PruebaSalidaComprasMyPeru({
  slug,
  numeroDni,
  empresarioId,
  date,
  redirectPath = "/compras-myperu",
  theme = "default",
  testUrl = `/event-pnte-public/compras-myperu-test-end/${slug}`,
  responsesUrl = "/event-pnte-public/compras-myperu-test-end-responses",
  showResults = false,
}: PruebaSalidaComprasMyPeruProps) {
  const buttonColors = theme === "reactiva"
    ? "bg-[#e93224] hover:bg-[#b71c1c]"
    : "bg-[#2b8aa8] hover:bg-[#20708a]";
  const [loading, setLoading] = useState(true);
  const [testEntrada, setTestEntrada] = useState([]);
  const [testSalida, setTestSalida] = useState([]);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('success');
  const [testError, setTestError] = useState<string | null>(null);
  const [result, setResult] = useState<TestResult | null>(null);

  const entradaRefs = useRef({});
  const salidaRefs = useRef({});

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setTestError(null);
    setAnswers({});
    setResult(null);
    (async () => {
      try {
        const res = await httpRequest({
          method: "GET",
          url: testUrl,
        });
        if (!mounted) return;
        const data = res?.data ?? {};
        setTestEntrada(Array.isArray(data.test_entrada) ? data.test_entrada : []);
        setTestSalida(Array.isArray(data.test_salida) ? data.test_salida : []);
      } catch (e) {
        console.error(e);
        if (mounted) {
          setTestError(e?.response?.data?.message || "No se pudo cargar la prueba de salida. Vuelve a intentarlo más adelante.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [slug, testUrl]);

  const handleAnswer = (section, idx, value) => {
    setAnswers(prev => ({ ...prev, [`${section}-${idx}`]: value }));
  };

  const handleSubmit = async () => {
    if (submitting || testError) return;

    const missing = [];
    testEntrada.forEach((_, i) => { if (!answers[`entrada-${i}`]) missing.push({ section: "entrada", idx: i }); });
    testSalida.forEach((_, i) => { if (!answers[`salida-${i}`]) missing.push({ section: "salida", idx: i }); });
    if (missing.length) {
      const first = missing[0];
      const ref = first.section === "entrada" ? entradaRefs.current[first.idx] : salidaRefs.current[first.idx];
      ref?.scrollIntoView({ behavior: "smooth", block: "center" });
      ref?.classList.add("ring-2", "ring-red-400");
      setTimeout(() => ref?.classList.remove("ring-2", "ring-red-400"), 1500);
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        slug,
        numero_dni: numeroDni,
        empresario_id: empresarioId || null,
        ...(date ? { fecha_seleccionada: date } : {}),
        test_salida: testEntrada.reduce((acc, _, i) => ({ ...acc, [`pregunta_${i + 1}`]: answers[`entrada-${i}`] }), {}),
        ratings: testSalida.reduce((acc, _, i) => ({ ...acc, [`rating_${i + 1}`]: answers[`salida-${i}`] }), {}),
      };
      const response = await httpRequest<TestResult>({
        method: "POST",
        url: responsesUrl,
        data: payload,
      });
      setResult(response);
      setModalType('success');
      setShowModal(true);
    } catch (e) {
      console.error(e);
      const status = e?.response?.status || e?.response?.data?.status;
      if (e?.response?.data?.reason === 'test_desactivado' || e?.response?.data?.reason === 'fecha_no_disponible') {
        setTestError(e.response.data.message);
      } else if (status === 409) {
        setModalType('already');
        setShowModal(true);
      } else {
        alert("Error al guardar respuestas");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl bg-white p-6">
        <p className="text-[#3e647d]">Cargando prueba...</p>
      </div>
    );
  }

  if (testError) {
    return (
      <div role="alert" className="rounded-xl border border-[#f0c27b]/40 bg-[#fff8ec] p-6 text-[#3e647d]">
        <h2 className="mb-3 text-[22px] font-bold text-[#124e78]">Prueba de salida no disponible</h2>
        <p>{testError}</p>
      </div>
    );
  }

  return (
    <>
      <div className="mx-auto max-w-3xl bg-white">
        <h2 className="text-[22px] font-bold text-[#124e78] mb-6">Prueba de salida</h2>
        <div className="space-y-6">
          {testEntrada.length ? testEntrada.map((q, i) => (
            <div key={q.id ?? i} ref={el => { entradaRefs.current[i] = el; }}>
              <Question theme={theme} number={i + 1} text={q.texto ?? q.pregunta} options={q.opciones ?? []} value={answers[`entrada-${i}`]} onChange={v => handleAnswer("entrada", i, v)} />
            </div>
          )) : <div className="rounded-xl border border-[#cfe0ec] p-6 text-[#3e647d]">No hay preguntas de entrada.</div>}
        </div>

        <h2 className="text-[22px] font-bold text-[#124e78] mt-10 mb-6">Encuesta de satisfacción</h2>
        <div className="space-y-6">
          {testSalida.length ? testSalida.map((q, i) => (
            <div key={q.id ?? i} ref={el => { salidaRefs.current[i] = el; }}>
              <RatingQuestion theme={theme} number={i + 1} text={q.texto ?? q.pregunta} options={q.opciones ?? []} value={answers[`salida-${i}`]} onChange={v => handleAnswer("salida", i, v)} />
            </div>
          )) : <div className="rounded-xl border border-[#cfe0ec] p-6 text-[#3e647d]">No hay preguntas de satisfacción.</div>}
        </div>

        <div className="mt-8 flex justify-end">
          <button onClick={handleSubmit} disabled={submitting} className={`rounded-md ${buttonColors} px-6 py-3 text-[14px] font-bold tracking-wide text-white transition-colors disabled:opacity-60`}>
            {submitting ? "Enviando..." : "Enviar"}
          </button>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div role="dialog" aria-modal="true" aria-labelledby="test-result-title" className={`relative max-h-[90vh] w-[90%] overflow-y-auto rounded-2xl bg-white p-8 text-center shadow-xl ${showResults && result && modalType === 'success' ? "max-w-2xl" : "max-w-md"}`}>
            <div className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full ${theme === "reactiva" ? "bg-[#fff5f5]" : "bg-[#e9f1f7]"}`}>
              <span className="text-2xl">{modalType === 'already' ? 'ℹ️' : '✅'}</span>
            </div>
            <h3 id="test-result-title" className="text-[20px] font-bold text-[#124e78]">{modalType === 'already' ? 'Ya registrado' : '¡Gracias por completar este test!'}</h3>
            <p className="mt-2 text-[14px] text-[#3e647d]">
              {modalType === 'already'
                ? 'El test de salida ya fue registrado anteriormente. Revisa más cursos que tenemos para ti.'
                : 'Nos da gusto que te sigas capacitando. Revisa más cursos que tenemos para ti.'}
            </p>
            {showResults && result && modalType === 'success' && (
              <div className="mt-6 text-left">
                <div className={`rounded-xl border p-5 text-center ${theme === "reactiva" ? "border-[#f8d7d5] bg-[#fff5f5]" : "border-[#cfe0ec] bg-[#f7fdff]"}`}>
                  <p className="text-sm font-semibold text-[#124e78]">Tu nota</p>
                  <p className={`mt-1 text-4xl font-extrabold ${theme === "reactiva" ? "text-[#e93224]" : "text-[#2b8aa8]"}`}>
                    {result.nota_salida == null ? "Por confirmar" : `${result.nota_salida} / 20`}
                  </p>
                  <div className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm text-[#3e647d]">
                    <span>Correctas: <strong>{result.correctas}</strong></span>
                    <span>Incorrectas: <strong>{result.incorrectas}</strong></span>
                    <span>Total: <strong>{result.total_preguntas}</strong></span>
                  </div>
                </div>
                {result.detalle_test_salida?.length > 0 && (
                  <div className="mt-5">
                    <h4 className="font-bold text-[#124e78]">Detalle de tus respuestas</h4>
                    <ul className="mt-3 space-y-3">
                      {result.detalle_test_salida.map((item) => (
                        <li key={item.numero} className={`rounded-lg border p-4 text-sm ${item.correcta ? "border-green-200 bg-green-50" : "border-[#f8d7d5] bg-[#fff5f5]"}`}>
                          <p className="font-semibold text-[#124e78]">{item.numero}. {item.pregunta}</p>
                          <p className={`mt-2 font-semibold ${item.correcta ? "text-green-700" : "text-[#e93224]"}`}>{item.correcta ? "Correcta" : "Incorrecta"}</p>
                          <p className="mt-1 text-[#3e647d]">Tu respuesta: {item.respuesta ?? "Sin respuesta válida"}</p>
                          {!item.correcta && (
                            <p className="mt-1 text-[#3e647d]">Respuesta correcta: {item.respuesta_correcta ?? "Por confirmar"}</p>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
            <button
              onClick={() => {
                window.location.href = getFrontendUrl(redirectPath);
              }}
              className={`mt-6 rounded-md ${buttonColors} px-6 py-3 text-[14px] font-bold text-white`}
            >
              Cerrar
            </button>
          </div>
        </div>
      )}
    </>
  );
}

function Question({ number, text, options, value, onChange, theme }) {
  return (
    <div className="rounded-xl border border-[#cfe0ec] p-5 md:p-6 bg-white">
      <p className="mb-4 text-[16px] font-semibold text-[#124e78]">{number}. {text}</p>
      <div className="space-y-2 pl-1">
        {(options || []).map((opt, idx) => {
          const optValue = opt.id ?? idx;
          const optLabel = opt.texto ?? opt.label ?? opt;
          const checked = String(value) === String(optValue);
          return (
            <label key={optValue} className="flex items-center gap-3 text-[15px] text-[#3e647d] cursor-pointer">
              <input type="radio" name={`q${number}`} value={optValue} checked={checked} onChange={() => onChange(optValue)} className={`h-4 w-4 ${theme === "reactiva" ? "accent-[#e93224]" : "accent-[#2b8aa8]"}`} />
              <span>{optLabel}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

function RatingQuestion({ number, text, options, value, onChange, theme }) {
  const defaultLabels = ["Muy insatisfecho", "Insatisfecho", "Poco satisfecho", "Satisfecho", "Muy satisfecho"];
  const opts = options?.length ? options : defaultLabels.map(l => ({ label: l }));
  return (
    <div className="rounded-xl border border-[#cfe0ec] p-5 md:p-6 bg-white">
      <p className="mb-5 text-[16px] font-semibold text-[#124e78]">{number}. {text}</p>
      <div className="flex flex-wrap justify-between gap-y-6">
        {opts.map((opt, i) => {
          const n = i + 1;
          const label = opt.label ?? opt.texto ?? defaultLabels[i] ?? `${n}`;
          const checked = String(value) === String(n);
          return (
            <div key={i} className="flex flex-col items-center w-[18%] min-w-[70px]">
              <label className="cursor-pointer">
                <input type="radio" name={`r${number}`} value={n} checked={checked} onChange={() => onChange(n)} className="sr-only" />
                <div className={`w-12 h-12 rounded-full border-2 flex items-center justify-center text-[16px] font-semibold transition-colors ${checked ? theme === "reactiva" ? "border-[#e93224] bg-[#fff5f5] text-[#e93224]" : "border-[#2b8aa8] bg-[#e9f1f7] text-[#124e78]" : "border-[#cfe0ec] text-[#124e78]"}`}>{n}</div>
              </label>
              <span className="mt-2 text-[12px] leading-snug text-center text-[#3e647d] whitespace-pre-line">{label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
