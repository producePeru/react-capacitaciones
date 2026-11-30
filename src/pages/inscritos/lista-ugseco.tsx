import { useEffect, useState } from "react";
import ugsecoIcon from "@/assets/icons/ugseco.ico";
import { useFavicon } from "@/hooks/useFavicon";
import { httpRequest } from "@/services/api";

interface InscritoUgseco {
  id?: number;
  ruc?: string;
  razon_social?: string | null;
  nombre_comercial?: string | null;
  sector_economico_id?: number | null;
  sector_economico_nombre?: string | null;
  rubro_id?: number | null;
  rubro_nombre?: string | null;
  actividad_comercial_id?: number | null;
  actividad_comercial_nombre?: string | null;
  region_id?: number | null;
  region_nombre?: string | null;
  provincia_id?: number | null;
  provincia_nombre?: string | null;
  distrito_id?: number | null;
  distrito_nombre?: string | null;
  direccion?: string | null;
  pais_id?: number | null;
  pais_nombre?: string | null;
  tipo_documento_id?: number | null;
  tipo_documento_nombre?: string | null;
  numero_dni?: string;
  numero_dni_empresario?: string;
  apellido_paterno?: string | null;
  apellido_materno?: string | null;
  nombres?: string | null;
  nombre_completo?: string | null;
  genero_id?: number | null;
  genero_avr?: string | null;
  discapacidad?: number | null;
  discapacidad_nombre?: string | null;
  celular?: string | null;
  correo_electronico?: string | null;
  cargo_empresa_id?: number | null;
  cargo_empresa_nombre?: string | null;
  fecha_nacimiento?: string | null;
  edad?: number | null;
  coop_nombre_institucion?: string | null;
  coop_rol_institucion?: string | null;
}

interface Evento {
  id?: number;
  slug?: string | null;
  tema?: string | null;
  fechas?: string[];
  horario?: string | null;
}

interface PaginatedResponse {
  current_page?: number;
  data?: InscritoUgseco[];
  from?: number;
  last_page?: number;
  path?: string;
  per_page?: number;
  to?: number;
  total?: number;
}

interface ApiResponse {
  status?: number;
  data?: PaginatedResponse;
  event?: Evento;
}

function Chip({
  children,
  variant = "neutral",
}: {
  children: React.ReactNode;
  variant?: "neutral" | "ok" | "warn" | "info";
}) {
  const variants: Record<string, string> = {
    neutral: "bg-[#f1f5f9] text-[#475569]",
    ok: "bg-[#ecfdf5] text-[#047857]",
    warn: "bg-[#fffbeb] text-[#b45309]",
    info: "bg-[#e6f3f7] text-[#1f7490]",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${variants[variant]}`}
    >
      {children}
    </span>
  );
}

const formatearFecha = (fecha: string | undefined) => {
  if (!fecha) return "-";
  const partes = fecha.split("-");
  if (partes.length === 3) return `${partes[2]}/${partes[1]}/${partes[0]}`;
  return fecha;
};

const chipTipoDoc = (valor: string | null | undefined) => {
  if (!valor) return <span className="text-[#64748b] text-[11px]">-</span>;
  return <Chip variant="info">{valor}</Chip>;
};

const ubicacion = (item: InscritoUgseco) =>
  [item.region_nombre, item.provincia_nombre, item.distrito_nombre].filter(Boolean).join(" / ") || "-";

const iniciales = (nombre?: string | null) => {
  if (!nombre) return "?";
  const p = nombre.trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p[1]?.[0] ?? "")).toUpperCase() || "?";
};

function Avatar({ nombre, size = "md" }: { nombre?: string | null; size?: "md" | "sm" }) {
  const dim = size === "md" ? "w-11 h-11 text-sm" : "w-9 h-9 text-xs";
  return (
    <div
      className={`${dim} shrink-0 rounded-full bg-[#e6f3f7] text-[#1f7490] font-bold flex items-center justify-center`}
      aria-hidden
    >
      {iniciales(nombre)}
    </div>
  );
}

/** Tarjeta para móviles (< md) */
function InscritoCard({ item }: { item: InscritoUgseco }) {
  return (
    <article className="rounded-3xl bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.06)]">
      {/* Participante */}
      <div className="flex items-start gap-3">
        <Avatar nombre={item.nombre_completo} />
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-bold text-[#1e293b] leading-snug break-words">
            {item.nombre_completo ?? "-"}
          </h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            {chipTipoDoc(item.tipo_documento_nombre)}
            <span className="text-[13px] font-medium text-[#64748b]">
              {item.numero_dni_empresario ?? "-"}
            </span>
          </div>
        </div>
      </div>

      {/* Contacto */}
      {(item.celular || item.correo_electronico) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {item.celular && (
            <a
              href={`tel:${item.celular}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#e6f3f7] px-3.5 py-2 text-[13px] font-semibold text-[#1f7490] active:bg-[#d3eaf1]"
            >
              <span aria-hidden>📱</span> {item.celular}
            </a>
          )}
          {item.correo_electronico && (
            <a
              href={`mailto:${item.correo_electronico}`}
              className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-[#f1f5f9] px-3.5 py-2 text-[13px] font-medium text-[#475569] active:bg-[#e2e8f0]"
            >
              <span aria-hidden>✉️</span>
              <span className="truncate">{item.correo_electronico}</span>
            </a>
          )}
        </div>
      )}

      {/* Empresa y ubicación */}
      <div className="mt-4 rounded-2xl bg-[#f8fafc] p-3.5 space-y-3">
        <div>
          <p className="text-[11px] font-semibold text-[#94a3b8]">MYPE / Empresa</p>
          <p className="mt-0.5 text-sm font-semibold text-[#1e293b]">RUC {item.ruc ?? "-"}</p>
          {item.razon_social && (
            <p className="mt-0.5 text-[13px] text-[#64748b] break-words">{item.razon_social}</p>
          )}
          {item.nombre_comercial && (
            <p className="mt-0.5 text-[13px] text-[#475569] italic break-words">
              {item.nombre_comercial}
            </p>
          )}
          {item.coop_nombre_institucion && (
            <p className="mt-1.5 text-[13px] font-medium text-[#1e293b] break-words">
              {item.coop_nombre_institucion}
            </p>
          )}
          {item.coop_rol_institucion && (
            <p className="text-[12px] text-[#64748b] break-words">{item.coop_rol_institucion}</p>
          )}
        </div>
        <div>
          <p className="text-[11px] font-semibold text-[#94a3b8]">Ubicación</p>
          <p className="mt-0.5 text-[13px] font-medium text-[#1e293b] break-words">
            📍 {ubicacion(item)}
          </p>
          {item.direccion && (
            <p className="mt-0.5 text-[13px] text-[#64748b] break-words">{item.direccion}</p>
          )}
        </div>
      </div>
    </article>
  );
}

export default function ListaUgseco() {
  useFavicon(ugsecoIcon);

  const [inscritos, setInscritos] = useState<InscritoUgseco[]>([]);
  const [loading, setLoading] = useState(true);
  const [initialLoad, setInitialLoad] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<{
    current_page?: number;
    last_page?: number;
    per_page?: number;
    total?: number;
    from?: number;
    to?: number;
  }>({});
  const [evento, setEvento] = useState<Evento | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch((prev) => {
        if (prev !== searchInput) setPage(1);
        return searchInput;
      });
    }, 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    let active = true;

    const loadInscritos = async () => {
      setLoading(true);
      setError(null);

      try {
        const response = await httpRequest<ApiResponse>({
          method: "GET",
          url: "event-pnte-public/inscritos-ugseco",
          params: { page, per_page: 50, name: search },
        });

        if (!active) return;

        const data = response.data?.data ?? null;
        const list = Array.isArray(data) ? data : data ? [data] : [];
        setInscritos(list);
        setMeta({
          current_page: response.data?.current_page,
          last_page: response.data?.last_page,
          per_page: response.data?.per_page,
          total: response.data?.total,
          from: response.data?.from,
          to: response.data?.to,
        });
        setEvento(response.event ?? null);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Error al cargar inscritos");
      } finally {
        if (active) {
          setLoading(false);
          setInitialLoad(false);
        }
      }
    };

    loadInscritos();

    return () => {
      active = false;
    };
  }, [page, search]);

  const goToPage = (p: number) => {
    setPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (initialLoad && loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-7 w-7 border-[3px] border-[#2b8aa8] border-t-transparent mb-3 mx-auto"></div>
          <p className="text-sm text-[#64748b] font-medium">Cargando inscritos…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4 py-20">
        <div className="w-14 h-14 rounded-full bg-[#fef2f2] text-[#dc2626] flex items-center justify-center text-xl mb-4">
          ⚠
        </div>
        <h2 className="text-base font-bold text-[#1e293b] mb-2 text-center">
          Error al cargar inscritos
        </h2>
        <p className="text-xs text-[#64748b] mb-6 max-w-xs text-center break-words">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="px-6 py-2.5 bg-[#2b8aa8] text-white rounded-full text-[13px] font-semibold hover:bg-[#20708a] transition-colors"
        >
          Reintentar
        </button>
      </div>
    );
  }

  const hasPagination = !!meta.last_page && meta.last_page > 1;

  return (
    <div className="min-h-screen bg-[#f4f7fa] pt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">
        {/* Encabezado */}
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mt-5 mb-5 sm:mb-8">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-[#1e293b] leading-tight">
              Lista UGSECO
            </h1>
            <p className="text-[13px] text-[#64748b] mt-0.5">Inscritos por actividad</p>
          </div>
          {evento?.tema && (
            <div className="self-start sm:self-auto max-w-full px-4 py-2 rounded-full bg-[#e6f3f7] text-[#1f7490] text-[12px] font-semibold break-words">
              {evento.tema}
            </div>
          )}
        </header>

        {/* Datos del evento */}
        {evento && (
          <div className="mb-5 sm:mb-6 rounded-3xl bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.05)]">
            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div className="flex items-start gap-3">
                <span className="w-9 h-9 shrink-0 rounded-full bg-[#e6f3f7] flex items-center justify-center" aria-hidden>🎯</span>
                <div className="min-w-0">
                  <dt className="text-[12px] font-semibold text-[#94a3b8]">Evento</dt>
                  <dd className="text-[#1e293b] font-medium break-words">
                    {evento.tema || "Evento UGSECO"}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="w-9 h-9 shrink-0 rounded-full bg-[#e6f3f7] flex items-center justify-center" aria-hidden>📅</span>
                <div className="min-w-0">
                  <dt className="text-[12px] font-semibold text-[#94a3b8]">Fecha</dt>
                  <dd className="text-[#1e293b] font-medium">
                    {evento.fechas?.length ? evento.fechas.map((f) => formatearFecha(f)).join(", ") : "-"}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="w-9 h-9 shrink-0 rounded-full bg-[#e6f3f7] flex items-center justify-center" aria-hidden>🕒</span>
                <div className="min-w-0">
                  <dt className="text-[12px] font-semibold text-[#94a3b8]">Horario</dt>
                  <dd className="text-[#1e293b] font-medium">{evento.horario ?? "-"}</dd>
                </div>
              </div>
            </dl>
          </div>
        )}

        {/* Buscador + contador */}
        <div className="mb-4 sm:mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-96">
            <span
              aria-hidden
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94a3b8] text-sm pointer-events-none"
            >
              🔍
            </span>
            <input
              type="search"
              inputMode="search"
              enterKeyHint="search"
              placeholder="Buscar por RUC, DNI o nombre…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setSearch(searchInput);
                  setPage(1);
                }
              }}
              className="w-full pl-11 pr-11 py-3 text-base sm:text-[13px] placeholder:text-[#94a3b8] bg-white rounded-full shadow-[0_2px_10px_rgba(15,23,42,0.06)] border border-transparent focus:border-[#2b8aa8] focus:ring-4 focus:ring-[#2b8aa8]/15 outline-none transition [&::-webkit-search-cancel-button]:appearance-none"
            />
            {searchInput && (
              <button
                type="button"
                aria-label="Limpiar búsqueda"
                onClick={() => {
                  setSearchInput("");
                  setSearch("");
                  setPage(1);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[#64748b] hover:bg-[#f1f5f9] transition-colors"
              >
                ✕
              </button>
            )}
          </div>

          <div className="sm:ml-auto flex items-center gap-2 text-[13px] text-[#64748b] px-1">
            <span className="font-bold text-[#1e293b]">{meta.total ?? 0}</span>
            <span>inscritos</span>
            {search && <Chip variant="info">filtrado</Chip>}
            {loading && (
              <span className="inline-block animate-spin rounded-full h-3.5 w-3.5 border-2 border-[#2b8aa8] border-t-transparent" />
            )}
          </div>
        </div>

        {/* Lista */}
        <div className={`transition-opacity ${loading ? "opacity-60" : "opacity-100"}`}>
          {/* Móvil: tarjetas */}
          <div className="md:hidden space-y-4">
            {inscritos.length === 0 ? (
              <div className="rounded-3xl bg-white px-4 py-12 text-center shadow-[0_2px_12px_rgba(15,23,42,0.05)]">
                <div className="mx-auto mb-3 w-12 h-12 rounded-full bg-[#f1f5f9] flex items-center justify-center text-xl" aria-hidden>🔎</div>
                <p className="text-sm text-[#475569] font-semibold">No se encontraron inscritos</p>
                {search && (
                  <p className="text-[12px] text-[#94a3b8] mt-1">Intenta con otro RUC, DNI o nombre.</p>
                )}
              </div>
            ) : (
              inscritos.map((item, i) => <InscritoCard key={item.id ?? i} item={item} />)
            )}
          </div>

          {/* Escritorio / tablet: tabla */}
          <div className="hidden md:block rounded-3xl bg-white shadow-[0_2px_12px_rgba(15,23,42,0.06)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-[13px]">
                <thead>
                  <tr className="bg-[#f8fafc]">
                    <th scope="col" className="px-5 lg:px-7 py-4 text-[12px] font-semibold text-[#64748b]">
                      MYPE / Empresa
                    </th>
                    <th scope="col" className="px-5 lg:px-7 py-4 text-[12px] font-semibold text-[#64748b]">
                      Ubicación
                    </th>
                    <th scope="col" className="px-5 lg:px-7 py-4 text-[12px] font-semibold text-[#64748b]">
                      Empresario / Participante
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f1f5f9]">
                  {inscritos.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-6 py-14 text-center">
                        <p className="text-sm text-[#475569] font-semibold">No se encontraron inscritos</p>
                        {search && (
                          <p className="text-[12px] text-[#94a3b8] mt-1">
                            Intenta con otro RUC, DNI o nombre.
                          </p>
                        )}
                      </td>
                    </tr>
                  ) : (
                    inscritos.map((item, i) => (
                      <tr key={item.id ?? i} className="hover:bg-[#f8fafc] transition-colors align-top">
                        <td className="px-5 lg:px-7 py-4">
                          <div className="text-sm font-semibold text-[#1e293b]">{item.ruc ?? "-"}</div>
                          {item.razon_social && (
                            <div className="mt-0.5 text-sm text-[#64748b] break-words max-w-[240px]">
                              {item.razon_social}
                            </div>
                          )}
                          {item.nombre_comercial && (
                            <div className="mt-0.5 text-sm text-[#475569] break-words max-w-[240px] italic">
                              {item.nombre_comercial}
                            </div>
                          )}
                          {item.coop_nombre_institucion && (
                            <div className="mt-1.5 text-sm text-[#1e293b] font-medium break-words max-w-[240px]">
                              {item.coop_nombre_institucion}
                            </div>
                          )}
                          {item.coop_rol_institucion && (
                            <div className="mt-0.5 text-[12px] text-[#64748b] break-words max-w-[240px]">
                              {item.coop_rol_institucion}
                            </div>
                          )}
                        </td>
                        <td className="px-5 lg:px-7 py-4">
                          <div className="text-sm font-medium text-[#1e293b]">{ubicacion(item)}</div>
                          {item.direccion && (
                            <div className="mt-1 text-sm text-[#64748b] break-words max-w-[220px]">
                              {item.direccion}
                            </div>
                          )}
                        </td>
                        <td className="px-5 lg:px-7 py-4">
                          <div className="flex items-start gap-3">
                            <Avatar nombre={item.nombre_completo} size="sm" />
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-[#1e293b]">
                                {item.nombre_completo ?? "-"}
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-2">
                                {chipTipoDoc(item.tipo_documento_nombre)}
                                <span className="text-[13px] text-[#64748b]">
                                  {item.numero_dni_empresario ?? "-"}
                                </span>
                              </div>
                              <div className="mt-2 text-[13px] text-[#64748b]">
                                📱 {item.celular ?? "-"}
                              </div>
                              <div className="mt-0.5 text-[13px] text-[#64748b] break-all">
                                ✉️ {item.correo_electronico ?? "-"}
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Paginación */}
        {hasPagination && (
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-[13px] text-[#64748b] text-center sm:text-left">
              Mostrando <span className="font-bold text-[#1e293b]">{meta.from}</span> a{" "}
              <span className="font-bold text-[#1e293b]">{meta.to}</span> de{" "}
              <span className="font-bold text-[#1e293b]">{meta.total}</span> inscritos
            </div>

            <div className="grid grid-cols-[1fr_auto_1fr] sm:flex items-center gap-2">
              <button
                onClick={() => goToPage(page > 1 ? page - 1 : 1)}
                disabled={page === 1 || loading}
                className="px-4 py-2.5 text-[13px] rounded-full bg-white text-[#475569] shadow-[0_2px_8px_rgba(15,23,42,0.06)] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#f8fafc] font-semibold"
              >
                ← Anterior
              </button>
              <span className="px-3 text-[13px] text-[#64748b] font-medium text-center whitespace-nowrap">
                {page} / {meta.last_page}
              </span>
              <button
                onClick={() => goToPage(page < meta.last_page! ? page + 1 : page)}
                disabled={page >= meta.last_page! || loading}
                className="px-4 py-2.5 text-[13px] rounded-full bg-[#2b8aa8] text-white shadow-[0_2px_8px_rgba(43,138,168,0.3)] disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#20708a] font-semibold"
              >
                Siguiente →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}