package com.pandelsur.service;

import java.util.List;

import com.pandelsur.dto.CategoriaRequest;
import com.pandelsur.dto.CategoriaResponse;
import com.pandelsur.exception.ApiException;
import com.pandelsur.model.Categoria;
import com.pandelsur.repository.CategoriaRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class CategoriaService {

    private final CategoriaRepository categoriaRepository;

    public CategoriaService(CategoriaRepository categoriaRepository) {
        this.categoriaRepository = categoriaRepository;
    }

    public List<CategoriaResponse> listar() {
        return categoriaRepository.findAll(Sort.by("nombre")).stream()
                .map(this::convertir)
                .toList();
    }

    public CategoriaResponse buscar(Long id) {
        return convertir(buscarEntidad(id));
    }

    @Transactional
    public CategoriaResponse crear(CategoriaRequest solicitud) {
        String nombre = solicitud.nombre().strip();

        if (categoriaRepository.existsByNombreIgnoreCase(nombre)) {
            throw new ApiException(HttpStatus.CONFLICT, "Ya existe una categoría con ese nombre.");
        }

        Categoria categoria = new Categoria();
        categoria.setNombre(nombre);

        return convertir(categoriaRepository.save(categoria));
    }

    @Transactional
    public CategoriaResponse actualizar(Long id, CategoriaRequest solicitud) {
        Categoria categoria = buscarEntidad(id);
        String nombre = solicitud.nombre().strip();

        if (categoriaRepository.existsByNombreIgnoreCaseAndIdNot(nombre, id)) {
            throw new ApiException(HttpStatus.CONFLICT, "Ya existe una categoría con ese nombre.");
        }

        categoria.setNombre(nombre);
        return convertir(categoriaRepository.save(categoria));
    }

    @Transactional
    public void eliminar(Long id) {
        Categoria categoria = buscarEntidad(id);

        try {
            categoriaRepository.delete(categoria);
            categoriaRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "No se puede eliminar una categoría asociada a productos.");
        }
    }

    private Categoria buscarEntidad(Long id) {
        return categoriaRepository.findById(id)
                .orElseThrow(() -> new ApiException(
                        HttpStatus.NOT_FOUND, "Categoría no encontrada."));
    }

    private CategoriaResponse convertir(Categoria categoria) {
        return new CategoriaResponse(categoria.getId(), categoria.getNombre());
    }
}