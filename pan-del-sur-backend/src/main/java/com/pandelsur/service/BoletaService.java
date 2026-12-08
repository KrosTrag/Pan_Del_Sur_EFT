package com.pandelsur.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;

import com.pandelsur.dto.BoletaRequest;
import com.pandelsur.dto.BoletaResponse;
import com.pandelsur.dto.DetalleBoletaRequest;
import com.pandelsur.dto.DetalleBoletaResponse;
import com.pandelsur.exception.ApiException;
import com.pandelsur.model.Boleta;
import com.pandelsur.model.DetalleBoleta;
import com.pandelsur.model.Producto;
import com.pandelsur.repository.BoletaRepository;
import com.pandelsur.repository.DetalleBoletaRepository;
import com.pandelsur.repository.ProductoRepository;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class BoletaService {

    private final BoletaRepository boletaRepository;
    private final DetalleBoletaRepository detalleRepository;
    private final ProductoRepository productoRepository;
    private final IdentidadClient identidadClient;

    public BoletaService(BoletaRepository boletaRepository,
                         DetalleBoletaRepository detalleRepository,
                         ProductoRepository productoRepository,
                         IdentidadClient identidadClient) {
        this.boletaRepository = boletaRepository;
        this.detalleRepository = detalleRepository;
        this.productoRepository = productoRepository;
        this.identidadClient = identidadClient;
    }

    public List<BoletaResponse> listar() {
        return boletaRepository.findAll(Sort.by(Sort.Direction.DESC, "id")).stream()
                .map(this::convertirBoleta)
                .toList();
    }

    public BoletaResponse buscar(Long id) {
        return convertirBoleta(buscarBoleta(id));
    }

    @Transactional
    public BoletaResponse crear(BoletaRequest solicitud) {
        var cliente = identidadClient.buscarCliente(solicitud.clienteId());
        return registrarVenta(cliente, solicitud.detalles());
    }

    @Transactional
    public BoletaResponse comprar(List<DetalleBoletaRequest> detalles) {
        var cliente = identidadClient.obtenerClienteActual();
        return registrarVenta(cliente, detalles);
    }

    private BoletaResponse registrarVenta(IdentidadClient.Cliente cliente,
                                          List<DetalleBoletaRequest> detalles) {
        Map<Long, Producto> productos = bloquearProductos(
                detalles.stream().map(DetalleBoletaRequest::productoId));

        Boleta boleta = new Boleta();
        boleta.asignarCliente(cliente.id(), cliente.nombre());
        boleta.setFechaEmision(LocalDateTime.now());
        boleta.setTotal(BigDecimal.ZERO);
        boletaRepository.save(boleta);

        for (DetalleBoletaRequest datos : detalles) {
            Producto producto = productos.get(datos.productoId());
            guardarDetalle(boleta, datos, producto);
        }

        return convertirBoleta(boleta);
    }

    @Transactional
    public BoletaResponse actualizar(Long id, BoletaRequest.Actualizacion solicitud) {
        Boleta boleta = bloquearBoletaEditable(id);
        var cliente = identidadClient.buscarCliente(solicitud.clienteId());
        boleta.asignarCliente(cliente.id(), cliente.nombre());
        return convertirBoleta(boleta);
    }

    @Transactional
    public void eliminar(Long id) {
        Boleta boleta = bloquearBoletaEditable(id);
        List<DetalleBoleta> detalles = detalleRepository.findAllByBoletaIdOrderByIdAsc(id);
        Map<Long, Producto> productos = bloquearProductos(
                detalles.stream().map(detalle -> detalle.getProducto().getId()));

        for (DetalleBoleta detalle : detalles) {
            Producto producto = productos.get(detalle.getProducto().getId());
            ajustarStock(producto, detalle.getCantidad());
        }

        detalleRepository.deleteAll(detalles);
        detalleRepository.flush();
        boletaRepository.delete(boleta);
    }

    public List<DetalleBoletaResponse> listarDetalles(Long boletaId) {
        buscarBoleta(boletaId);
        return detalleRepository.findAllByBoletaIdOrderByIdAsc(boletaId).stream()
                .map(this::convertirDetalle)
                .toList();
    }

    public DetalleBoletaResponse buscarDetalle(Long boletaId, Long detalleId) {
        buscarBoleta(boletaId);
        return convertirDetalle(buscarDetalleEntidad(boletaId, detalleId));
    }

    @Transactional
    public DetalleBoletaResponse agregarDetalle(Long boletaId, DetalleBoletaRequest solicitud) {
        Boleta boleta = bloquearBoletaEditable(boletaId);
        Producto producto = bloquearProducto(solicitud.productoId());

        return convertirDetalle(guardarDetalle(boleta, solicitud, producto));
    }

    @Transactional
    public DetalleBoletaResponse actualizarDetalle(Long boletaId, Long detalleId,
                                                   DetalleBoletaRequest solicitud) {
        Boleta boleta = bloquearBoletaEditable(boletaId);
        DetalleBoleta detalle = buscarDetalleEntidad(boletaId, detalleId);
        Long productoAnteriorId = detalle.getProducto().getId();
        Long nuevoProductoId = solicitud.productoId();
        Map<Long, Producto> productos = bloquearProductos(
                Stream.of(productoAnteriorId, nuevoProductoId));

        Producto nuevoProducto = productos.get(nuevoProductoId);
        BigDecimal subtotalAnterior = subtotal(detalle);

        if (productoAnteriorId.equals(nuevoProductoId)) {
            long diferencia = (long) detalle.getCantidad() - solicitud.cantidad();
            ajustarStock(nuevoProducto, diferencia);
        } else {
            ajustarStock(productos.get(productoAnteriorId), detalle.getCantidad());
            ajustarStock(nuevoProducto, -(long) solicitud.cantidad());
            detalle.setProducto(nuevoProducto);
            detalle.setPrecioUnitario(nuevoProducto.getPrecio());
        }

        detalle.setCantidad(solicitud.cantidad());
        cambiarTotal(boleta, subtotal(detalle).subtract(subtotalAnterior));

        return convertirDetalle(detalle);
    }

    @Transactional
    public void eliminarDetalle(Long boletaId, Long detalleId) {
        Boleta boleta = bloquearBoletaEditable(boletaId);
        DetalleBoleta detalle = buscarDetalleEntidad(boletaId, detalleId);

        if (detalleRepository.countByBoletaId(boletaId) == 1) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "La boleta debe conservar al menos un detalle. Puedes eliminar la boleta completa.");
        }

        Producto producto = bloquearProducto(detalle.getProducto().getId());
        ajustarStock(producto, detalle.getCantidad());
        cambiarTotal(boleta, subtotal(detalle).negate());
        detalleRepository.delete(detalle);
    }

    private DetalleBoleta guardarDetalle(Boleta boleta, DetalleBoletaRequest solicitud,
                                        Producto producto) {
        ajustarStock(producto, -(long) solicitud.cantidad());

        DetalleBoleta detalle = new DetalleBoleta();
        detalle.setBoleta(boleta);
        detalle.setProducto(producto);
        detalle.setCantidad(solicitud.cantidad());
        detalle.setPrecioUnitario(producto.getPrecio());

        cambiarTotal(boleta, subtotal(detalle));
        return detalleRepository.save(detalle);
    }

    private void ajustarStock(Producto producto, long diferencia) {
        long stockResultante = producto.getStock() + diferencia;

        if (stockResultante < 0) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Stock insuficiente para el producto " + producto.getCodigo() + ".");
        }

        if (stockResultante > Integer.MAX_VALUE) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "El stock resultante supera el máximo permitido.");
        }

        producto.setStock((int) stockResultante);
    }

    private void cambiarTotal(Boleta boleta, BigDecimal diferencia) {
        BigDecimal total = boleta.getTotal().add(diferencia);

        if (total.precision() > 18) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "El total de la boleta supera el máximo permitido.");
        }

        boleta.setTotal(total);
    }

    private BigDecimal subtotal(DetalleBoleta detalle) {
        return detalle.getPrecioUnitario().multiply(BigDecimal.valueOf(detalle.getCantidad()));
    }

    private Boleta buscarBoleta(Long id) {
        return boletaRepository.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Boleta no encontrada."));
    }

    @Transactional
    public DetalleBoletaResponse registrarDevolucion(Long boletaId, Long detalleId, int cantidad) {
        bloquearBoleta(boletaId);
        DetalleBoleta detalle = buscarDetalleEntidad(boletaId, detalleId);

        if (detalle.getFechaDevolucion() != null) {
            throw new ApiException(HttpStatus.CONFLICT, "Esta línea ya tiene una devolución.");
        }

        if (cantidad <= 0 || cantidad > detalle.getCantidad()) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "La cantidad a devolver debe estar entre 1 y la cantidad vendida.");
        }

        Producto producto = bloquearProducto(detalle.getProducto().getId());
        ajustarStock(producto, cantidad);
        detalle.registrarDevolucion(cantidad, LocalDateTime.now());

        return convertirDetalle(detalle);
    }

    private Boleta bloquearBoletaEditable(Long boletaId) {
        Boleta boleta = bloquearBoleta(boletaId);

        if (detalleRepository.existsByBoletaIdAndFechaDevolucionIsNotNull(boletaId)) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "La boleta tiene devoluciones registradas y debe conservarse para el historial.");
        }

        return boleta;
    }

    private Boleta bloquearBoleta(Long id) {
        return boletaRepository.buscarParaActualizar(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Boleta no encontrada."));
    }

    private DetalleBoleta buscarDetalleEntidad(Long boletaId, Long detalleId) {
        return detalleRepository.findByIdAndBoletaId(detalleId, boletaId)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, "Detalle no encontrado en esta boleta."));
    }

    private Producto bloquearProducto(Long id) {
        return productoRepository.buscarParaActualizar(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, "Producto no encontrado."));
    }

    private Map<Long, Producto> bloquearProductos(Stream<Long> ids) {
        Map<Long, Producto> productos = new HashMap<>();

        for (Long id : ids.distinct().sorted().toList()) {
            productos.put(id, bloquearProducto(id));
        }

        return productos;
    }

    private BoletaResponse convertirBoleta(Boleta boleta) {
        List<DetalleBoletaResponse> detalles = detalleRepository
                .findAllByBoletaIdOrderByIdAsc(boleta.getId()).stream()
                .map(this::convertirDetalle)
                .toList();

        return new BoletaResponse(
                boleta.getId(),
                boleta.getClienteId(),
                boleta.getClienteNombre(),
                boleta.getFechaEmision(),
                boleta.getTotal(),
                detalles
        );
    }

    private DetalleBoletaResponse convertirDetalle(DetalleBoleta detalle) {
        Producto producto = detalle.getProducto();

        return new DetalleBoletaResponse(
                detalle.getId(),
                producto.getId(),
                producto.getCodigo(),
                producto.getNombre(),
                detalle.getCantidad(),
                detalle.getPrecioUnitario(),
                subtotal(detalle),
                detalle.getCantidadDevuelta(),
                detalle.getFechaDevolucion()
        );
    }
}