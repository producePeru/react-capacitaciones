import { Navigate, type RouteObject } from "react-router-dom";
import { lazy } from "react";

const Inicio = lazy(() => import("@/pages/index/inicio"));
const Asistencia = lazy(() => import("@/pages/ugseco/asistencia"));
const AsistenciaGeneral = lazy(() => import("@/pages/asistencias/asistencia-general"));
const CoursesTemplate = lazy(() => import("@/pages/ugseco/capacitaciones"));
const Diagnostico = lazy(() => import("@/pages/ugseco/diagnóstico"));
const Inscripciones = lazy(() => import("@/pages/ugseco/inscripciones"));
const InscripcionesSinCooperativa = lazy(() => import("@/pages/ugseco/inscripciones-sin-cooperativa"));
const AsistenciaPresencialUgseco = lazy(() => import("@/pages/ugseco/asistencia-presencial"));
const ListaUgseco = lazy(() => import("@/pages/inscritos/lista-ugseco"));
const TuEmpresa = lazy(() => import("@/pages/mypes/tu-empresa"));
const ActualizarDatosFeriantes = lazy(() => import("@/pages/ferias/actualizar-datos-feriantes"));

const CapacitacionesComprasMYPEru = lazy(() => import("@/pages/compras-myperu/capacitaciones"));
const InscripcionesComprasMYPEru = lazy(() => import("@/pages/compras-myperu/inscripciones"));
import ComprasMyperuPruebaSalida from "@/pages/compras-myperu/prueba-salida";

const CapacitacionesReactivaSector = lazy(() => import("@/pages/reactiva-sector/capacitaciones"));
const InscripcionesReactivaSector = lazy(() => import("@/pages/reactiva-sector/inscripciones"));
import ReactivaPruebaSalida from "@/pages/reactiva-sector/prueba-salida";

import RegistroGeneral from "@/pages/inscripciones/registro";
import RegistroSoloInstituciones from "@/pages/inscripciones/registro-solo-instituciones";

export const routes: RouteObject[] = [

  {
    path: "/",
    element: <Inicio />,
  },
  {
    path: "/mypes/tu-empresa",
    element: <TuEmpresa />,
  },
  {
    path: "/ferias/actualizar-datos-feriantes",
    element: <ActualizarDatosFeriantes />,
  },
  {
    path: "/ugseco/capacitaciones",
    element: <CoursesTemplate />,
  },
  {
    path: "/ugseco/inscripciones",
    element: <Inscripciones />,
  },
  {
    path: "/ugseco/asistencia",
    element: <Asistencia />,
  },
  {
    path: "/ugseco/diagnostico",
    element: <Diagnostico />,
  },
  {
    path: "/ugseco/inscripciones-sin-cooperativa",
    element: <InscripcionesSinCooperativa />,
  },
  {
    path: "/ugseco/asistencia-presencial",
    element: <AsistenciaPresencialUgseco />,
  },
  {
    path: "/inscritos/lista-ugseco",
    element: <ListaUgseco />,
  },

  //===================================> compras MYPEruuu
  {
    path: "/compras-myperu",
    element: <CapacitacionesComprasMYPEru />,
  },
  {
    path: "/compras-myperu/inscripciones",
    element: <InscripcionesComprasMYPEru />,
  },
  {
    path: "/compras-myperu/prueba-salida",
    element: <ComprasMyperuPruebaSalida />,
  },

  //===================================> Reactiva sector Textil
  {
    path: "/reactiva-sector",
    element: <CapacitacionesReactivaSector />,
  },
  {
    path: "/reactiva-sector/inscripciones",
    element: <InscripcionesReactivaSector />,
  },
  {
    path: "/reactiva-sector/prueba-salida",
    element: <ReactivaPruebaSalida />,
  },


  {
    path: "/registro",
    element: <RegistroGeneral />,
  },
  {
    path: "/registro-instituciones",
    element: <RegistroSoloInstituciones />,
  },

  {
    path: "/asistencia",
    element: <AsistenciaGeneral />,
  },

  {
    path: "*",
    element: <Navigate to="/ugseco/capacitaciones" replace />,
  },


];
