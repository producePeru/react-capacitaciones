import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import comprasIcon from "@/assets/icons/reactiva.ico";
import cooperativaMype from "@/assets/images/cooperativa-mype.png";
import PruebaSalidaComprasMyPeru from "@/components/test/PruebaSalidaComprasMyPeru";
import { Button } from "@/components/tailgrids/core/button";
import { Input, type InputProps } from "@/components/tailgrids/core/input";
import { Label } from "@/components/tailgrids/core/label";
import {
  NativeSelect,
  NativeSelectOption,
  type NativeSelectProps,
} from "@/components/tailgrids/core/native-select";
import { useFavicon } from "@/hooks/useFavicon";
import { httpRequest } from "@/services/api";
import { getDocumentTypes, type SelectOption } from "@/services/selects";

const brandFieldCls =
  "h-[45px] border-[#a7a7a7] focus:border-[#e93224] focus:ring-[#e93224]/25";

function BrandInput(props: InputProps) {
  const { className, ...rest } = props;
  return <Input {...rest} className={`${brandFieldCls} ${className ?? ""}`} />;
}

function BrandSelect(props: NativeSelectProps) {
  const { children, className, ...rest } = props;
  return (
    <NativeSelect {...rest} className={`${brandFieldCls} ${className ?? ""}`}>
      {children}
    </NativeSelect>
  );
}

type EventState = "proximo" | "disponible" | "finalizado" | "sin_fechas";

type CourseDetail = {
  slug: string;
  tema: string | null;
  fechas: string[] | null;
  horario: unknown;
  modalidad: string | null;
  asesor: string | null;
  link?: string | null;
  direccion?: string | null;
  estado?: EventState;
  fecha_hoy?: string | null;
  proxima_fecha?: string | null;
  asistencias_habilitadas?: boolean;
  switch_test?: number | null;
};

type EventInfoResponse = {
  status: number;
  message?: string;
  data?: CourseDetail;
};

type Enrollment = {
  slug: string;
  tema: string | null;
  fechas: string[] | null;
  horario: unknown;
  modalidad: string | null;
  link: string | null;
  participante?: {
    nombres?: string | null;
    apellido_paterno?: string | null;
    apellido_materno?: string | null;
  } | null;
  asistencia?: {
    marcada?: boolean;
    habilitada?: boolean;
    fecha?: string | null;
    fecha_hora?: string | null;
  } | null;
};

type EnrollmentResponse = {
  status: number;
  message?: string;
  data?: Enrollment;
};

type AsistenciaForm = {
  documentType: string;
  documentNumber: string;
};

const emptyAsistenciaForm: AsistenciaForm = {
  documentType: "",
  documentNumber: "",
};

const DOCUMENT_RULES = [
  { match: "DNI", length: 8, name: "DNI" },
  { match: "CARNET DE EXTRANJER", length: 9, name: "Carnet de Extranjería" },
  { match: "PASAPORTE", length: 12, name: "Pasaporte" },
  {
    match: "PERMISO TEMPORAL DE PERMANENCIA",
    length: 9,
    name: "PTP",
  },
] as const;

function normalizeOptionLabel(label: string) {
  return label.trim().toUpperCase();
}

function getDocumentRule(documentTypes: SelectOption[], value: string) {
  return DOCUMENT_RULES.find((rule) =>
    documentTypes.some(
      (option) =>
        String(option.value) === value &&
        normalizeOptionLabel(option.label).startsWith(rule.match)
    )
  );
}

function getApiError(error: unknown, fallback: string) {
  if (
    axios.isAxiosError<{
      message?: string;
      errors?: Record<string, string[]>;
    }>(error)
  ) {
    const data = error.response?.data;
    const firstValidationError = data?.errors
      ? Object.values(data.errors).flat()[0]
      : undefined;

    return firstValidationError ?? data?.message ?? fallback;
  }

  return fallback;
}

function formatFechaLarga(fecha?: string | null) {
  if (!fecha) return "Por confirmar";

  const date = new Date(`${fecha}T00:00:00`);

  if (Number.isNaN(date.getTime())) return "Por confirmar";

  return date.toLocaleDateString("es-PE", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatHora(horario: unknown) {
  if (Array.isArray(horario)) {
    const rangos = horario.flatMap((item) => {
      if (typeof item === "string" && item.trim() !== "") {
        return [item.trim()];
      }

      if (item && typeof item === "object") {
        const sesion = item as { horaInicio?: unknown; horaFin?: unknown };
        const inicio =
          typeof sesion.horaInicio === "string" ? sesion.horaInicio.trim() : "";
        const fin =
          typeof sesion.horaFin === "string" ? sesion.horaFin.trim() : "";

        if (inicio && fin) return [`${inicio} - ${fin}`];
        if (inicio) return [inicio];
      }

      return [];
    });

    return [...new Set(rangos)].join(" / ") || "Por confirmar";
  }

  if (typeof horario === "string" && horario.trim() !== "") {
    return horario;
  }

  return "Por confirmar";
}

function ScheduleList({
  fechas,
  horario,
}: {
  fechas: string[];
  horario: unknown;
}) {
  const hora = formatHora(horario);
  const items: (string | null)[] = fechas.length ? fechas : [null];
  const horaPorFecha = (fecha: string | null) => {
    if (!fecha || !Array.isArray(horario)) return hora;

    const sesionesDeFecha = horario.filter((sesion) => {
      if (!sesion || typeof sesion !== "object") return false;
      const fechaSesion = (sesion as { fecha?: unknown }).fecha;
      return typeof fechaSesion === "string" && fechaSesion.slice(0, 10) === fecha;
    });

    return formatHora(sesionesDeFecha.length ? sesionesDeFecha : horario);
  };

  return (
    <div className="mt-5">
      <p className="text-[13px] font-bold uppercase tracking-wide text-[#124e78]">
        Horarios
      </p>
      <ul className="mt-2 space-y-2">
        {items.map((fecha, index) => (
          <li
            key={`${fecha ?? "sin-fecha"}-${index}`}
            className="flex items-center gap-2 text-[14px] text-[#3e647d]"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#e93224"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 6v6l4 2" />
            </svg>
            <span className="font-semibold text-[#124e78]">
              {formatFechaLarga(fecha)}
            </span>
            <span>{horaPorFecha(fecha)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function HeroBanner({ course, selectedDate }: { course: CourseDetail | null; selectedDate: string }) {
  const fecha = selectedDate || course?.proxima_fecha || course?.fechas?.[0] || null;
  const esVirtual =
    (course?.modalidad ?? "").trim().toUpperCase() === "VIRTUAL";

  return (
    <div className="grid bg-[#fffcfb] md:grid-cols-[1fr_380px]">
      <div className="relative px-8 py-8 md:px-14 md:py-12">

        <span className="inline-flex rounded-full bg-[#fff5f5] px-3 py-1 text-[12px] font-semibold uppercase tracking-wide text-[#e93224] mb-3">
          Prueba de salida - Reactiva
        </span>

        <h2 className="max-w-3xl text-[24px] font-extrabold leading-[1.15] md:text-[30px]">
          <span className="text-[#e93224]">
            {course?.tema ?? "En el crecimiento de tu empresa"}
          </span>
        </h2>

        <div className="mt-4 space-y-1.5 text-[14.5px] leading-relaxed">
          <p className="flex items-center gap-2">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#e93224" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <path d="M16 2v4M8 2v4M3 10h18" />
            </svg>
            <span className="font-semibold text-[#124e78]">Fecha: </span>
            <span className="text-[#3e647d]">{formatFechaLarga(fecha)}</span>
          </p>
          {/* <p className="flex items-center gap-2">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#e93224" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 6v6l4 2" />
            </svg>
            <span className="font-semibold text-[#124e78]">Hora: </span>
            <span className="text-[#3e647d]">{formatHora(course?.horario)}</span>
          </p> */}

          {!esVirtual && course?.direccion && (
            <p className="flex items-start gap-2">
              <svg className="mt-0.5 shrink-0" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#e93224" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 1118 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span className="min-w-0 break-words text-[#3e647d]">
                <span className="font-semibold text-[#124e78]">
                  Dirección:{" "}
                </span>
                {course.direccion}
              </span>
            </p>
          )}
          <p className="flex items-center gap-2">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#e93224" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            <span className="font-semibold text-[#124e78]">Capacitador: </span>
            <span className="text-[#3e647d]">
              {course?.asesor ?? "Por confirmar"}
            </span>
          </p>
        </div>
      </div>

      <div className="relative m-0 hidden h-auto items-center justify-center overflow-hidden bg-[#fffcfb] p-0 md:flex">
        <img
          src={cooperativaMype}
          alt="Cooperativa MYPE"
          className="m-0 block h-[210px] w-auto max-w-full object-contain object-center p-0 md:h-[280px]"
        />
      </div>
    </div>
  );
}

function PageLoading() {
  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#fffcfb] px-6">
      <div className="flex flex-col items-center gap-4 text-center">
        <span className="h-12 w-12 animate-spin rounded-full border-4 border-[#e93224]/25 border-t-[#e93224]" />
        <p className="text-[15px] font-semibold text-[#124e78]">
          Cargando capacitación...
        </p>
        <p className="text-[13px] text-[#3e647d]">
          Un momento, estamos preparando la información.
        </p>
      </div>
    </div>
  );
}

function UnavailablePanel({
  course,
  slug,
}: {
  course: CourseDetail;
  slug: string | null;
}) {
  const fechaHoy = course.fecha_hoy ?? new Date().toISOString().split("T")[0];
  const fechas = (course.fechas ?? []).filter((fecha) => fecha >= fechaHoy);
  const primeraFecha = fechas[0] ?? null;
  const proximaFecha = course.proxima_fecha ?? primeraFecha;
  const estado = course.estado ?? "sin_fechas";
  const inicioPendiente = Boolean(
    course.fecha_hoy && primeraFecha && course.fecha_hoy < primeraFecha
  );

  let titulo = "Prueba de salida";
  let detalle = "La prueba de salida solo está disponible en las fechas programadas del evento.";
  let mensajeEnlace = "Si aún no estás inscrito, puedes registrarte aquí:";

  if (estado === "proximo") {
    titulo = inicioPendiente
      ? `Este test se habilita el ${formatFechaLarga(primeraFecha)}`
      : `La prueba de salida se habilita el ${formatFechaLarga(proximaFecha)}`;
    detalle = inicioPendiente
      ? "El formulario de la Prueba de salida se habilitará ese día."
      : "El formulario solo está disponible en las fechas programadas del evento.";
  } else if (estado === "finalizado") {
    titulo = "Este evento ya finalizó";
    detalle = "La prueba de salida ya no está disponible.";
    mensajeEnlace = "Puedes revisar las próximas capacitaciones aquí:";
  } else if (estado === "sin_fechas") {
    titulo = "Este evento aún no tiene fechas programadas";
    detalle = "Vuelve a consultar más adelante para conocer las fechas de la capacitación.";
    mensajeEnlace = "Mientras tanto, puedes revisar las capacitaciones disponibles:";
  }

  const registrationUrl = slug
    ? `/reactiva-sector/inscripciones?slug=${encodeURIComponent(slug)}`
    : "/reactiva-sector/inscripciones";
  const actionUrl = estado === "finalizado" ? "/reactiva-sector/capacitaciones" : registrationUrl;
  const actionLabel =
    estado === "finalizado"
      ? "Ver otras capacitaciones"
      : "Ir al formulario de inscripción";

  return (
    <div className="rounded-xl border border-[#f0c27b]/40 bg-[#fff8ec] p-6 md:p-8">
      <span className="inline-flex rounded-full bg-[#f7ecd2] px-3 py-1 text-[12px] font-semibold uppercase tracking-wide text-[#8a5a00]">
        Prueba de salida
      </span>

      <h3 className="mt-4 text-[22px] font-bold leading-tight text-[#124e78] md:text-[26px]">
        {titulo}
      </h3>

      <p className="mt-3 text-[14px] leading-relaxed text-[#3e647d]">
        {detalle}
      </p>

      {fechas.length > 0 && (
        <ScheduleList fechas={fechas} horario={course.horario} />
      )}

      <p className="mt-6 text-[13px] text-[#3e647d]">{mensajeEnlace}</p>

      <Link
        to={actionUrl}
        className="mt-3 inline-flex items-center justify-center rounded-md bg-[#e93224] px-8 py-3 text-[14px] font-bold tracking-[0.12em] text-white transition-colors hover:bg-[#b71c1c]"
      >
        {actionLabel}
      </Link>
    </div>
  );
}

function LoadErrorPanel({ hasSlug }: { hasSlug: boolean }) {
  return (
    <div className="rounded-xl border border-input-error/30 bg-input-error/5 p-6 text-sm text-input-error">
      {hasSlug
        ? "No se pudo cargar la información de la capacitación. Vuelva a seleccionarla desde el listado."
        : "No se indicó la capacitación. Vuelva a seleccionarla desde el listado."}
      <div className="mt-4">
        <Link
          to="/reactiva-sector/capacitaciones"
          className="inline-flex items-center justify-center rounded-md bg-[#e93224] px-6 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-[#b71c1c]"
        >
          Ver capacitaciones
        </Link>
      </div>
    </div>
  );
}

export default function ComprasMyperuPruebaSalida() {
  useFavicon(comprasIcon);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Reactiva | Prueba salida";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const slug = searchParams.get("slug");
  const [loadedCourse, setLoadedCourse] = useState<{
    slug: string;
    course: CourseDetail | null;
  } | null>(null);
  const [redirecting, setRedirecting] = useState(false);
  const [infoRefreshKey, setInfoRefreshKey] = useState(0);

  useEffect(() => {
    if (!slug) return;

    let active = true;

    httpRequest<EventInfoResponse>({
      method: "GET",
      url: `event-pnte-public/asistencia-info/${encodeURIComponent(slug)}`,
    })
      .then((response) => {
        if (!active) return;

        setLoadedCourse({ slug, course: response.data ?? null });
      })
      .catch(() => {
        if (active) setLoadedCourse({ slug, course: null });
      });

    return () => {
      active = false;
    };
  }, [slug, infoRefreshKey]);

  useEffect(() => {
    if (!redirecting || !slug) return;

    const timer = window.setTimeout(() => {
      navigate(`/reactiva-sector/inscripciones?slug=${encodeURIComponent(slug)}`);
    }, 1800);

    return () => window.clearTimeout(timer);
  }, [redirecting, navigate, slug]);

  const [documentTypes, setDocumentTypes] = useState<SelectOption[]>([]);

  useEffect(() => {
    let active = true;

    getDocumentTypes()
      .then((options) => {
        if (active) setDocumentTypes(options);
      })
      .catch(() => {
        if (active) setDocumentTypes([]);
      });

    return () => {
      active = false;
    };
  }, []);

  const [form, setForm] = useState<AsistenciaForm>(emptyAsistenciaForm);
  const [showErrors, setShowErrors] = useState(false);
  const [accessError, setAccessError] = useState<string | null>(null);
  const [alreadyCompletedMessage, setAlreadyCompletedMessage] = useState<string | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [dateChoice, setDateChoice] = useState<{ slug: string | null; date: string } | null>(null);
  const [dismissedDateKey, setDismissedDateKey] = useState<string | null>(null);

  const isLoadingCourse = Boolean(slug) && loadedCourse?.slug !== slug;
  const course = loadedCourse?.slug === slug ? loadedCourse.course : null;
  const testEnabled = Number(course?.switch_test) === 1;
  const testDateBlocked = course?.estado === "finalizado" || course?.estado === "sin_fechas";
  const availableDates = course?.fechas ?? [];
  const dateKey = JSON.stringify([slug, availableDates]);
  const selectedDate = dateChoice?.slug === slug && availableDates.includes(dateChoice.date)
    ? dateChoice.date
    : availableDates[0] ?? "";
  const showDateModal = testEnabled && !enrollment && availableDates.length > 1 && dismissedDateKey !== dateKey;

  const documentRule = getDocumentRule(documentTypes, form.documentType);

  const update = (patch: Partial<AsistenciaForm>) => {
    setForm((current) => ({ ...current, ...patch }));
    setAccessError(null);
    setRedirecting(false);
  };

  const handleDocumentTypeChange = (value: string) => {
    const nextRule = getDocumentRule(documentTypes, value);

    setForm((current) => ({
      ...current,
      documentType: value,
      documentNumber: nextRule
        ? current.documentNumber.slice(0, nextRule.length)
        : current.documentNumber,
    }));
    setAccessError(null);
    setRedirecting(false);
  };

  const documentTypeError =
    showErrors && form.documentType === ""
      ? "Selecciona el tipo de documento."
      : null;

  const documentNumberError =
    showErrors && form.documentNumber.trim() === ""
      ? "Ingresa el número de documento."
      : showErrors &&
        documentRule &&
        form.documentNumber.length !== documentRule.length
        ? `El ${documentRule.name} debe tener ${documentRule.length} dígitos.`
        : null;

  const documentNumberValid =
    form.documentNumber.trim() !== "" &&
    (!documentRule || form.documentNumber.length === documentRule.length);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!testEnabled || submitting) return;

    setShowErrors(true);
    setAccessError(null);
    setRedirecting(false);

    if (!form.documentType || !documentNumberValid) return;

    if (!selectedDate || showDateModal) {
      setAccessError("Selecciona la fecha de asistencia para empezar.");
      return;
    }

    if (!slug) {
      setAccessError(
        "No se pudo identificar la capacitación. Vuelva a seleccionarla desde el listado."
      );
      return;
    }

    setSubmitting(true);

    httpRequest<EnrollmentResponse>({
      method: "POST",
      url: "event-pnte-public/reactiva-esta-inscrito-en-este-evento",
      data: {
        slug,
        tipo_documento_id: Number(form.documentType),
        numero_dni: form.documentNumber.trim(),
        fecha_seleccionada: selectedDate,
      },
    })
      .then((response) => {
        if (response.status === 200 && response.data) {
          setEnrollment(response.data);
          return;
        }

        setAccessError(
          response.message ??
          "No encontramos tu inscripción a esta capacitación."
        );
      })
      .catch((error: unknown) => {
        if (
          axios.isAxiosError<{ message?: string; reason?: string }>(error)
        ) {
          const data = error.response?.data;

          if (data?.reason === "test_ya_realizado") {
            setAlreadyCompletedMessage(data.message ?? "Ya has realizado tu prueba de salida.");
            return;
          }

          if (
            error.response?.status === 404 &&
            data?.reason === "not_registered"
          ) {
            setAccessError(
              data.message ??
              "No encontramos tu inscripción. Te llevaremos al formulario de inscripción."
            );
            setRedirecting(true);
            return;
          }

          if (data?.reason === "fecha_no_disponible" || data?.reason === "test_desactivado") {
            setAccessError(
              data.message ??
              "La prueba de salida no está disponible."
            );
            setInfoRefreshKey((key) => key + 1);
            return;
          }
        }

        setAccessError(
          getApiError(
            error,
            "No encontramos tu inscripción a esta capacitación. Verifica tus datos."
          )
        );
      })
      .finally(() => {
        setSubmitting(false);
      });
  };

  if (isLoadingCourse) {
    return <PageLoading />;
  }

  return (
    <>
      {alreadyCompletedMessage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 py-6" role="dialog" aria-modal="true" aria-labelledby="prueba-realizada-title" aria-describedby="prueba-realizada-message">
          <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-2xl">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#fff5f5] text-2xl" aria-hidden="true">✅</div>
            <h3 id="prueba-realizada-title" className="text-xl font-bold text-[#124e78]">Ya has realizado tu prueba</h3>
            <p id="prueba-realizada-message" className="mt-3 text-sm leading-relaxed text-[#3e647d]">{alreadyCompletedMessage}</p>
            <button type="button" onClick={() => setAlreadyCompletedMessage(null)} className="mt-6 rounded-md bg-[#e93224] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#b71c1c]">Cerrar</button>
          </div>
        </div>
      )}
      {showDateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 py-6" role="dialog" aria-modal="true" aria-labelledby="prueba-fecha-title">
          <div className="max-h-full w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <h3 id="prueba-fecha-title" className="text-lg font-bold text-[#124e78]">Selecciona la fecha de asistencia</h3>
            <p className="mt-1 text-sm text-[#3e647d]">Elige la fecha en la que te inscribiste para iniciar la prueba de salida.</p>
            <div className="mt-4 grid gap-3">
              {availableDates.map((date) => (
                <button
                  key={date}
                  type="button"
                  onClick={() => {
                    setDateChoice({ slug, date });
                    setAccessError(null);
                  }}
                  aria-pressed={selectedDate === date}
                  className={`w-full rounded-lg border px-4 py-3 text-left text-sm transition ${selectedDate === date ? "border-[#e93224] bg-[#fff8f7]" : "border-[#e0e0e0] hover:border-[#e93224]/50"}`}
                >
                  <span className="font-semibold">
                    {new Date(date + "T00:00:00").toLocaleDateString("es-PE", { day: "2-digit", month: "long", year: "numeric" })}
                  </span>
                </button>
              ))}
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" onClick={() => setDismissedDateKey(dateKey)} className="rounded-md px-4 py-2 text-sm font-semibold text-[#124e78] hover:bg-gray-100">Cancelar</button>
              <button type="button" onClick={() => setDismissedDateKey(dateKey)} className="rounded-md bg-[#e93224] px-4 py-2 text-sm font-bold text-white hover:bg-[#b71c1c]">Continuar</button>
            </div>
          </div>
        </div>
      )}
    <div className="min-h-screen w-full bg-[#fff] py-6">
      <div className="mx-auto w-full max-w-[1000px] px-4 md:px-8">
        <section className="relative min-h-[94vh] overflow-hidden rounded-md border border-[#e0e0e0] bg-white shadow-[0_12px_24px_rgba(0,0,0,0.08)]">
          <HeroBanner course={course} selectedDate={selectedDate} />

          <div className="h-[8px] w-full bg-[#e93224]" />

          <div className="px-8 py-6 md:px-14 md:py-10">
            {!course ? (
              <LoadErrorPanel hasSlug={Boolean(slug)} />
            ) : !testEnabled && testDateBlocked ? (
              <UnavailablePanel course={course} slug={slug} />
            ) : !testEnabled ? (
              <div role="status" className="rounded-xl border border-[#f0c27b]/40 bg-[#fff8ec] p-6 md:p-8">
                <h3 className="text-[22px] font-bold text-[#124e78]">
                  Prueba de salida desactivada
                </h3>
                <p className="mt-3 text-[14px] text-[#3e647d]">
                  Espera a que el asesor lo habilite para continuar.
                </p>
                {/* <Button
                  type="button"
                  onClick={() => setInfoRefreshKey((key) => key + 1)}
                  className="mt-6 bg-[#e93224] px-6 hover:bg-[#b71c1c]"
                >
                  Actualizar estado
                </Button> */}
              </div>
            ) : enrollment ? (
              <PruebaSalidaComprasMyPeru
                key={slug}
                theme="reactiva"
                showResults
                responsesUrl="event-pnte-public/reactiva-respuestas-prueba-salida"
                redirectPath="/reactiva-sector"
                slug={slug}
                numeroDni={form.documentNumber}
                date={selectedDate}
                horarioInicio={""}
                horarioFin={""}
              />
            ) : (
              <form
                noValidate
                onSubmit={handleSubmit}
                className="[&_label]:text-[14px] [&_label]:font-normal"
              >
                <h3 className="mb-4 text-[15px] font-bold text-[#e93224]">
                  Desarrollar la Prueba de Salida
                </h3>
                <p className="mb-6 text-[14px] text-[#3e647d]">
                  Ingresa tus datos para iniciar la Prueba de Salida
                </p>
                {selectedDate && (
                  <div className="mb-6 flex flex-wrap items-center gap-3 text-sm text-[#3e647d]">
                    <span>Fecha seleccionada: <strong>{formatFechaLarga(selectedDate)}</strong></span>
                    {availableDates.length > 1 && (
                      <button type="button" disabled={submitting || redirecting} onClick={() => setDismissedDateKey(null)} className="font-semibold text-[#e93224] underline disabled:opacity-60">
                        Cambiar fecha
                      </button>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 items-start gap-x-6 gap-y-5 md:grid-cols-3">
                  <div className="flex min-w-0 flex-col gap-2">
                    <Label htmlFor="tipo-documento">Tipo de documento</Label>
                    <BrandSelect
                      id="tipo-documento"
                      value={form.documentType}
                      variant={documentTypeError ? "error" : "default"}
                      onChange={(event: ChangeEvent<HTMLSelectElement>) =>
                        handleDocumentTypeChange(event.target.value)
                      }
                      aria-invalid={documentTypeError ? true : undefined}
                      aria-describedby={
                        documentTypeError
                          ? "tipo-documento-error"
                          : undefined
                      }
                    >
                      <NativeSelectOption value="">
                        Seleccione el tipo
                      </NativeSelectOption>
                      {documentTypes.map((option) => (
                        <NativeSelectOption
                          key={String(option.value)}
                          value={String(option.value)}
                        >
                          {option.label}
                        </NativeSelectOption>
                      ))}
                    </BrandSelect>
                    {documentTypeError && (
                      <p
                        id="tipo-documento-error"
                        className="text-xs text-input-error"
                      >
                        {documentTypeError}
                      </p>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-col gap-2">
                    <Label htmlFor="numero-documento">
                      Número de documento
                    </Label>
                    <BrandInput
                      id="numero-documento"
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder={
                        documentRule
                          ? `Ingrese los ${documentRule.length} dígitos`
                          : "Ingrese el número de documento"
                      }
                      maxLength={documentRule?.length ?? 12}
                      value={form.documentNumber}
                      onChange={(event: ChangeEvent<HTMLInputElement>) =>
                        update({
                          documentNumber: event.target.value
                            .replace(/\D/g, "")
                            .slice(0, documentRule?.length ?? 12),
                        })
                      }
                      state={documentNumberError ? "error" : "default"}
                      aria-invalid={documentNumberError ? true : undefined}
                      aria-describedby={
                        documentNumberError
                          ? "numero-documento-error"
                          : undefined
                      }
                    />
                    {documentNumberError && (
                      <p
                        id="numero-documento-error"
                        className="text-xs text-input-error"
                      >
                        {documentNumberError}
                      </p>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-col gap-2">
                    <span className="hidden h-[20px] md:block" aria-hidden="true" />
                    <Button
                      type="submit"
                      disabled={submitting || redirecting || !testEnabled}
                      className="h-[45px] w-full bg-[#e93224] px-8 hover:bg-[#b71c1c] focus:ring-[#e93224]/30"
                    >
                      {submitting ? "VALIDANDO..." : "Empezar"}
                    </Button>
                  </div>
                </div>

                {accessError && (
                  <p className="mt-6 rounded-lg border border-input-error/30 bg-input-error/5 px-4 py-3 text-sm text-input-error">
                    {accessError}
                  </p>
                )}

                {redirecting && (
                  <p className="mt-2 text-sm font-semibold text-[#e93224]">
                    Redirigiendo al formulario de inscripción...
                  </p>
                )}
              </form>
            )}
          </div>
        </section>
      </div>
    </div>
    </>
  );
}
