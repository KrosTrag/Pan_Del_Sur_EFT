package com.pandelsur.integration;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pandelsur.model.Categoria;
import com.pandelsur.model.Producto;
import com.pandelsur.model.Rol;
import com.pandelsur.repository.BoletaRepository;
import com.pandelsur.repository.CategoriaRepository;
import com.pandelsur.repository.DetalleBoletaRepository;
import com.pandelsur.repository.ProductoRepository;
import com.pandelsur.security.JwtUtil;
import com.pandelsur.service.IdentidadClient;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource("classpath:operaciones-test.properties")
class ApiPanDelSurTest {

    private static final String API = "/api/v1";
    private static final long ADMIN_ID = 1L;
    private static final long VENDEDOR_ID = 2L;
    private static final long CLIENTE_ID = 3L;

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper mapper;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private CategoriaRepository categoriaRepository;

    @Autowired
    private ProductoRepository productoRepository;

    @Autowired
    private BoletaRepository boletaRepository;

    @Autowired
    private DetalleBoletaRepository detalleRepository;

    @MockitoBean
    private IdentidadClient identidadClient;

    private Producto producto;
    private Producto productoConPocoStock;

    @BeforeEach
    void prepararDatos() {
        String sufijo = UUID.randomUUID().toString().substring(0, 8);

        Categoria categoria = new Categoria();
        categoria.setNombre("Pan de prueba " + sufijo);
        categoria = categoriaRepository.save(categoria);

        producto = crearProducto("PR-A-" + sufijo, categoria, 10);
        productoConPocoStock = crearProducto("PR-B-" + sufijo, categoria, 1);

        when(identidadClient.buscarCliente(CLIENTE_ID))
                .thenReturn(new IdentidadClient.Cliente(
                        CLIENTE_ID, "Cliente de prueba", Rol.CLIENTE));
    }

    @Test
    void compruebaAutenticacionYPermisosPorRol() throws Exception {
        mvc.perform(get(API + "/productos"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.codigo").value(401));

        mvc.perform(get(API + "/categorias")
                        .header(HttpHeaders.AUTHORIZATION, tokenAdmin()))
                .andExpect(status().isOk());

        String tokenVendedor = bearer(VENDEDOR_ID, Rol.VENDEDOR);
        mvc.perform(get(API + "/boletas")
                        .header(HttpHeaders.AUTHORIZATION, tokenVendedor))
                .andExpect(status().isOk());

        mvc.perform(post(API + "/categorias")
                        .header(HttpHeaders.AUTHORIZATION, tokenVendedor)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nombre\":\"Categoria prohibida\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.codigo").value(403));

        String tokenCliente = bearer(CLIENTE_ID, Rol.CLIENTE);
        mvc.perform(get(API + "/productos")
                        .header(HttpHeaders.AUTHORIZATION, tokenCliente))
                .andExpect(status().isOk());

        mvc.perform(get(API + "/boletas")
                        .header(HttpHeaders.AUTHORIZATION, tokenCliente))
                .andExpect(status().isForbidden());
    }

    @Test
    void calculaElTotalDescuentaStockYLoReponeAlEliminar() throws Exception {
        String token = tokenAdmin();
        byte[] respuesta = mvc.perform(post(API + "/boletas")
                        .header(HttpHeaders.AUTHORIZATION, token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jsonBoleta(List.of(detalle(producto, 2)))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.total").value(3000))
                .andExpect(jsonPath("$.detalles[0].cantidad").value(2))
                .andReturn()
                .getResponse()
                .getContentAsByteArray();

        long boletaId = mapper.readTree(respuesta).get("id").asLong();
        assertEquals(8, stockActual(producto));

        mvc.perform(delete(API + "/boletas/{id}", boletaId)
                        .header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isNoContent());

        assertEquals(10, stockActual(producto));

        mvc.perform(get(API + "/boletas/{id}", boletaId)
                        .header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isNotFound());
    }

    @Test
    void revierteTodaLaVentaCuandoElSegundoProductoNoTieneStock() throws Exception {
        long boletasAntes = boletaRepository.count();
        long detallesAntes = detalleRepository.count();

        mvc.perform(post(API + "/boletas")
                        .header(HttpHeaders.AUTHORIZATION, tokenAdmin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jsonBoleta(List.of(
                                detalle(producto, 2),
                                detalle(productoConPocoStock, 5)))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.mensaje").value(
                        "Stock insuficiente para el producto "
                                + productoConPocoStock.getCodigo() + "."));

        assertEquals(boletasAntes, boletaRepository.count());
        assertEquals(detallesAntes, detalleRepository.count());
        assertEquals(10, stockActual(producto));
        assertEquals(1, stockActual(productoConPocoStock));
    }

    @Test
    void rechazaUnaCantidadIgualACero() throws Exception {
        mvc.perform(post(API + "/boletas")
                        .header(HttpHeaders.AUTHORIZATION, tokenAdmin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(jsonBoleta(List.of(detalle(producto, 0)))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.mensaje").value("La cantidad debe ser mayor que cero."));

        assertEquals(10, stockActual(producto));
    }

    private Producto crearProducto(String codigo, Categoria categoria, int stock) {
        Producto nuevoProducto = new Producto();
        nuevoProducto.setCodigo(codigo);
        nuevoProducto.setNombre("Producto " + codigo);
        nuevoProducto.setCategoria(categoria);
        nuevoProducto.setTiempoProduccionMinutos(30);
        nuevoProducto.setPrecio(BigDecimal.valueOf(1500));
        nuevoProducto.setStock(stock);
        return productoRepository.save(nuevoProducto);
    }

    private String tokenAdmin() {
        return bearer(ADMIN_ID, Rol.ADMINISTRADOR);
    }

    private String bearer(long usuarioId, Rol rol) {
        return "Bearer " + jwtUtil.generar(usuarioId, rol);
    }

    private String jsonBoleta(List<Map<String, Object>> detalles) throws Exception {
        return mapper.writeValueAsString(Map.of(
                "clienteId", CLIENTE_ID,
                "detalles", detalles));
    }

    private Map<String, Object> detalle(Producto producto, int cantidad) {
        return Map.of("productoId", producto.getId(), "cantidad", cantidad);
    }

    private int stockActual(Producto producto) {
        return productoRepository.findById(producto.getId()).orElseThrow().getStock();
    }
}