import Header from "../organisms/Header";
import Footer from "../organisms/Footer";
import ListaCarrito from "../organisms/carrito/ListaCarrito";
import MapaUbicacion from "../organisms/carrito/MapaUbicacion";
import BotonVolver from "../atoms/botones/BotonVolver";
import TituloRedondeado from "../atoms/TituloRedondeado";

const CarritoTemplate = ({
  confirmando,
  errorPedido,
  pedidoCreado,
  onConfirmarPedido
}) => {
  return (
    <div className="d-flex flex-column min-vh-100">
      <Header />

      {/* Contenido dinámico que cambia según la pantalla */}
      <main className="flex-grow-1 container pt-5 mb-4">
        <BotonVolver label="← Ir al catálogo" ruta="/catalogo" />
        <TituloRedondeado texto="Carrito" />
        <ListaCarrito
          confirmando={confirmando}
          errorPedido={errorPedido}
          pedidoCreado={pedidoCreado}
          onConfirmarPedido={onConfirmarPedido}
        />
        <MapaUbicacion />
      </main>
      <Footer />
    </div>
  );
};

export default CarritoTemplate;