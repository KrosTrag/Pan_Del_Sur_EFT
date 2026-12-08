package com.pandelsur.service;

import java.util.List;
import java.util.Locale;

import com.pandelsur.dto.CategoriaResponse;
import com.pandelsur.dto.ProductoRequest;
import com.pandelsur.dto.ProductoResponse;
import com.pandelsur.exception.ApiException;
import com.pandelsur.model.Categoria;
import com.pandelsur.model.Producto;
import com.pandelsur.repository.CategoriaRepository;
import com.pandelsur.repository.ProductoRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class ProductoService {

    private final ProductoRepository productoRepository;
    private final CategoriaRepository categoriaRepository;

    public ProductoService(ProductoRepository productoRepository,
                           CategoriaRepository categoriaRepository) {
        this.productoRepository = productoRepository;
        this.categoriaRepository = categoriaRepository;
    }

    public List<ProductoResponse> listar() {
        return productoRepository.findAll(Sort.by("codigo")).stream()
                .map(this::convertir)
                .toList();
    }

    public ProductoResponse buscar(Long id) {
        return convertir(buscarEntidad(id));
    }

    @Transactional
    public ProductoResponse crear(ProductoRequest solicitud) {
        String codigo = solicitud.codigo().strip().toUpperCase(Locale.ROOT);

        if (productoRepository.existsByCodigoIgnoreCase(codigo)) {
            throw new ApiException(HttpStatus.CONFLICT, "Ya existe un producto con ese código.");
        }

        Producto producto = new Producto();
        aplicarDatos(producto, solicitud, codigo);

        return convertir(productoRepository.save(producto));
    }

    @Transactional
    public ProductoResponse actualizar(Long id, ProductoRequest solicitud) {
        Producto producto = productoRepository.buscarParaActualizar(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, "Producto no encontrado."));
        String codigo = solicitud.codigo().strip().toUpperCase(Locale.ROOT);

        if (productoRepository.existsByCodigoIgnoreCaseAndIdNot(codigo, id)) {
            throw new ApiException(HttpStatus.CONFLICT, "Ya existe un producto con ese código.");
        }

        aplicarDatos(producto, solicitud, codigo);
        return convertir(productoRepository.save(producto));
    }

    @Transactional
    public void eliminar(Long id) {
        Producto producto = buscarEntidad(id);

        try {
            productoRepository.delete(producto);
            productoRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "No se puede eliminar un producto asociado a una boleta.");
        }
    }

    private void aplicarDatos(Producto producto, ProductoRequest solicitud, String codigo) {
        Categoria categoria = categoriaRepository.findById(solicitud.categoriaId())
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, "Categoría no encontrada."));

        producto.setCodigo(codigo);
        producto.setNombre(solicitud.nombre().strip());
        producto.setCategoria(categoria);
        producto.setTiempoProduccionMinutos(solicitud.tiempoProduccionMinutos());
        producto.setPrecio(solicitud.precio());
        producto.setStock(solicitud.stock());
    }

    private Producto buscarEntidad(Long id) {
        return productoRepository.findById(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, "Producto no encontrado."));
    }

    private ProductoResponse convertir(Producto producto) {
        Categoria categoria = producto.getCategoria();

        return new ProductoResponse(
                producto.getId(),
                producto.getCodigo(),
                producto.getNombre(),
                new CategoriaResponse(categoria.getId(), categoria.getNombre()),
                producto.getTiempoProduccionMinutos(),
                producto.getPrecio(),
                producto.getStock()
        );
    }
}