package com.medk.app.ui.admin

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.DeleteOutline
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Inventory2
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.LifecycleResumeEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.navigation.NavHostController
import com.medk.app.MedkApp
import com.medk.app.core.friendly
import com.medk.app.data.Category
import com.medk.app.data.Product
import com.medk.app.data.ProductInput
import com.medk.app.data.Section
import com.medk.app.ui.components.EmptyBox
import com.medk.app.ui.components.LocalToast
import com.medk.app.ui.components.MedkCard
import com.medk.app.ui.components.MedkTextField
import com.medk.app.ui.components.MedkTopBar
import com.medk.app.ui.components.NetImage
import com.medk.app.ui.components.Pill
import com.medk.app.ui.components.PriceBlock
import com.medk.app.ui.components.PrimaryButton
import com.medk.app.ui.components.StateView
import com.medk.app.ui.components.actionVm
import com.medk.app.ui.components.loadVm
import com.medk.app.ui.navigation.Routes
import com.medk.app.ui.theme.MedkColors
import kotlinx.coroutines.launch
import com.medk.app.ui.theme.MedkShapes

data class ProductAdminData(val products: List<Product>, val categories: List<Category>, val sections: List<Section>, val allowed: Set<String>?,
                            /** owner only: sellers to assign products to (id → name) */
                            val sellers: Map<String, String> = emptyMap())

private suspend fun loadAdminCatalog(): ProductAdminData {
    val c = MedkApp.container
    val me = c.auth.profile ?: error("not signed in")
    val allowed = c.admin.mySectionIds(me)
    val cats = c.catalog.categories(force = true)
    val sections = c.catalog.allSections(force = true)
    val owner = me.roleEnum == com.medk.app.data.Role.OWNER
    // owner: every product; seller: ONLY his own store (enforced by the security rules too)
    val products = if (owner) c.catalog.allProducts() else c.catalog.myProducts()
    val sellers = if (owner) runCatching { c.admin.staff().filter { it.roleEnum == com.medk.app.data.Role.STAFF }.associate { it.id to it.displayName } }
        .getOrDefault(emptyMap()) else emptyMap()
    return ProductAdminData(products, cats, sections, allowed, sellers)
}

@Composable
fun AdminProductsScreen(nav: NavHostController, asTab: Boolean = false) {
    val c = MedkApp.container
    val vm = loadVm("admin-products") { loadAdminCatalog() }
    LifecycleResumeEffect(Unit) { vm.load(silent = true); onPauseOrDispose { } }
    val state by vm.state.collectAsStateWithLifecycle()
    var query by rememberSaveable { mutableStateOf("") }
    var catFilter by rememberSaveable { mutableStateOf<String?>(null) }      // null = first category with products; "*" = all
    var secFilter by rememberSaveable { mutableStateOf<String?>(null) }      // null = all sub-sections
    var toDelete by remember { mutableStateOf<Product?>(null) }
    val scope = rememberCoroutineScope()
    val toast = LocalToast.current
    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        topBar = { Box(Modifier.statusBarsPadding()) { MedkTopBar("إدارة المنتجات", onBack = if (asTab) null else ({ nav.popBackStack() })) } },
        floatingActionButton = {
            ExtendedFloatingActionButton(onClick = { nav.navigate(Routes.productEdit()) }, modifier = Modifier.padding(bottom = com.medk.app.ui.components.LocalBottomBarInset.current), shape = MedkShapes.ChamferSm, containerColor = MedkColors.Purple, contentColor = Color.White,
                icon = { Icon(Icons.Filled.Add, null) }, text = { Text("منتج جديد") })
        },
    ) { pad ->
        Column(Modifier.padding(pad)) {
            StateView(state, { vm.load() }) { d ->
                val sectionNames = d.sections.associate { it.id to it.name }
                val cats = d.categories.filter { cat -> d.products.any { it.categoryId == cat.id } }
                val cat = when (catFilter) { "*" -> null; null -> cats.firstOrNull()?.id; else -> catFilter }
                val secsOfCat = d.sections.filter { s -> s.categoryId == cat && d.products.any { it.sectionId == s.id } }
                val searching = query.isNotBlank()
                // searching looks everywhere; otherwise only the chosen category / sub-section
                val list = d.products.filter { p ->
                    if (searching) p.name.contains(query.trim(), ignoreCase = true)
                    else (cat == null || p.categoryId == cat) && (secFilter == null || p.sectionId == secFilter)
                }
                MedkTextField(query, { query = it }, "بحث في كل المنتجات", Modifier.padding(horizontal = 16.dp), leading = Icons.Filled.Search)
                if (!searching && cats.isNotEmpty()) {
                    androidx.compose.foundation.lazy.LazyRow(contentPadding = PaddingValues(horizontal = 16.dp, vertical = 6.dp),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        items(cats, key = { "c-" + it.id }) { cg ->
                            androidx.compose.material3.FilterChip(cat == cg.id, { catFilter = cg.id; secFilter = null },
                                { Text("${cg.name} (${d.products.count { it.categoryId == cg.id }})") })
                        }
                        item(key = "all") {
                            androidx.compose.material3.FilterChip(catFilter == "*", { catFilter = "*"; secFilter = null },
                                { Text("الكل (${d.products.size})") })
                        }
                    }
                    if (cat != null && secsOfCat.size > 1) androidx.compose.foundation.lazy.LazyRow(
                        contentPadding = PaddingValues(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        item(key = "s-all") {
                            androidx.compose.material3.FilterChip(secFilter == null, { secFilter = null }, { Text("كل الأقسام الفرعية") })
                        }
                        items(secsOfCat, key = { "s-" + it.id }) { sc ->
                            androidx.compose.material3.FilterChip(secFilter == sc.id, { secFilter = sc.id },
                                { Text("${sc.name} (${d.products.count { it.sectionId == sc.id }})") })
                        }
                    }
                }
                if (d.allowed != null && d.allowed.isEmpty()) EmptyBox(Icons.Filled.Inventory2, "لا توجد أقسام مسموحة",
                    "اطلب من المالك منحك صلاحية على أقسام محددة")
                else if (list.isEmpty()) EmptyBox(Icons.Filled.Inventory2, "لا توجد منتجات", "أضف منتجك الأول بالضغط على «منتج جديد»")
                else LazyColumn(contentPadding = PaddingValues(16.dp, 12.dp, 16.dp, 96.dp + com.medk.app.ui.components.LocalBottomBarInset.current), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    items(list, key = { it.id }) { p ->
                        MedkCard(onClick = { nav.navigate(Routes.productEdit(p.id)) }, padding = PaddingValues(10.dp)) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Box(Modifier.size(64.dp).clip(MedkShapes.Small)) { NetImage(p.cover, Modifier.fillMaxSize()) }
                                Spacer(Modifier.width(10.dp))
                                Column(Modifier.weight(1f)) {
                                    Text(p.name, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    Text((p.sectionId?.let { sectionNames[it] } ?: "بدون قسم فرعي") +
                                        (if (d.allowed == null) " • " + (p.sellerId?.let { d.sellers[it] ?: "بائع" } ?: "المتجر الرئيسي") else ""),
                                        style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        PriceBlock(p.priceUsd, p.priceDzd, Modifier.weight(1f))
                                        Pill(if (p.inStock) (p.stock?.let { "المخزون $it" } ?: "متوفر") else "غير متوفر",
                                            if (p.inStock) MedkColors.Success else MedkColors.Danger)
                                    }
                                }
                                Column {
                                    IconButton({ nav.navigate(Routes.productEdit(p.id)) }) { Icon(Icons.Filled.Edit, "تعديل") }
                                    IconButton({ toDelete = p }) { Icon(Icons.Filled.DeleteOutline, "حذف", tint = MedkColors.Danger) }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
    toDelete?.let { p ->
        AlertDialog({ toDelete = null }, title = { Text("حذف المنتج؟") }, text = { Text("سيتم حذف «${p.name}» نهائياً. الطلبات السابقة تحتفظ بنسخة من الاسم والسعر.") },
            confirmButton = { TextButton({
                toDelete = null
                scope.launch { try { c.admin.deleteProduct(p.id); toast("تم الحذف"); vm.load(silent = true) } catch (e: Exception) { toast(e.friendly()) } }
            }) { Text("حذف", color = MedkColors.Danger) } },
            dismissButton = { TextButton({ toDelete = null }) { Text("إلغاء") } })
    }
}

@Composable
fun ProductEditScreen(id: String?, nav: NavHostController) {
    val c = MedkApp.container
    val vm = loadVm("product-edit-$id") { loadAdminCatalog() to id?.let { c.catalog.product(it) } }
    val state by vm.state.collectAsStateWithLifecycle()
    val toast = LocalToast.current
    val action = actionVm("product-save")
    val busy by action.busy.collectAsStateWithLifecycle()

    Column(Modifier.fillMaxSize().statusBarsPadding()) {
        MedkTopBar(if (id == null) "منتج جديد" else "تعديل المنتج", onBack = { nav.popBackStack() })
        StateView(state, { vm.load() }) { (d, existing) ->
            val allowedSections = d.sections.filter { d.allowed == null || it.id in d.allowed }
            val allowedCats = d.categories.filter { cat -> d.allowed == null || allowedSections.any { it.categoryId == cat.id } }
            var categoryId by rememberSaveable { mutableStateOf(existing?.categoryId ?: allowedCats.firstOrNull()?.id) }
            var sectionId by rememberSaveable { mutableStateOf(existing?.sectionId) }
            var name by rememberSaveable { mutableStateOf(existing?.name ?: "") }
            var desc by rememberSaveable { mutableStateOf(existing?.description ?: "") }
            var priceUsd by rememberSaveable { mutableStateOf(existing?.priceUsd?.plain() ?: "") }
            var priceDzd by rememberSaveable { mutableStateOf(existing?.priceDzd?.plain() ?: "") }
            var stock by rememberSaveable { mutableStateOf(existing?.stock?.toString() ?: "") }
            var available by rememberSaveable { mutableStateOf(existing?.isAvailable ?: true) }
            var sellerId by rememberSaveable { mutableStateOf(existing?.sellerId) }
            var pricing by rememberSaveable { mutableStateOf(existing?.pricing ?: com.medk.app.data.Product.PRICING_FIXED) }
            var unit by rememberSaveable { mutableStateOf(existing?.unit ?: "") }
            var inputLabel by rememberSaveable { mutableStateOf(existing?.inputLabel ?: "") }
            var unitBase by rememberSaveable { mutableStateOf(existing?.unitBase?.takeIf { existing.isPerUnit }?.toString() ?: "100") }
            var minAmount by rememberSaveable { mutableStateOf(existing?.minAmount?.toString() ?: "") }
            var maxAmount by rememberSaveable { mutableStateOf(existing?.maxAmount?.toString() ?: "") }
            // packages editor rows: amount, DZD, USD (text)
            val pkgs = remember { mutableStateListOf<Triple<String, String, String>>().apply {
                existing?.packages?.forEach { add(Triple(it.amount.toString(), it.priceDzd.plain(), it.priceUsd.plain())) }
                if (isEmpty()) add(Triple("", "", ""))
            } }
            val parsedPkgs = pkgs.mapNotNull { (a, dz, us) ->
                val am = a.toIntOrNull(); val pd = dz.toPriceOrNull(); val pu = us.toPriceOrNull()
                if (am != null && am > 0 && pd != null && pu != null) com.medk.app.data.PricePackage(am, pd, pu) else null
            }.sortedBy { it.amount }
            val images = remember { mutableStateListOf<String>().apply { existing?.images?.let { addAll(it) } } }
            val sectionsForCat = allowedSections.filter { it.categoryId == categoryId }
            LaunchedEffect(categoryId) { if (sectionId != null && sectionsForCat.none { it.id == sectionId }) sectionId = null }
            val sectionRequired = d.allowed != null
            val isPkg = pricing == com.medk.app.data.Product.PRICING_PACKAGES
            val isUnit = pricing == com.medk.app.data.Product.PRICING_PER_UNIT
            val base = unitBase.toIntOrNull(); val mn = minAmount.toIntOrNull(); val mx = maxAmount.toIntOrNull()
            val pricingValid = when {
                isPkg -> parsedPkgs.isNotEmpty() && parsedPkgs.size == pkgs.count { it.first.isNotBlank() || it.second.isNotBlank() || it.third.isNotBlank() }
                isUnit -> priceUsd.toPriceOrNull() != null && priceDzd.toPriceOrNull() != null && base != null && base >= 1 &&
                    mn != null && mx != null && mn >= 1 && mx >= mn
                else -> priceUsd.toPriceOrNull() != null && priceDzd.toPriceOrNull() != null
            }
            val valid = categoryId != null && name.trim().length >= 2 && pricingValid &&
                (stock.isBlank() || stock.toIntOrNull()?.let { it >= 0 } == true) && (!sectionRequired || sectionId != null)

            Column(Modifier.weight(1f).verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text("صور المنتج", style = MaterialTheme.typography.titleMedium)
                LazyRow(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    items(images.toList()) { url ->
                        Box {
                            Box(Modifier.size(96.dp).clip(MedkShapes.Card)) { NetImage(url, Modifier.fillMaxSize()) }
                            Box(Modifier.align(Alignment.TopEnd).padding(4.dp).size(26.dp).clip(CircleShape).background(Color.Black.copy(.6f)),
                                contentAlignment = Alignment.Center) {
                                IconButton({ images.remove(url) }, Modifier.size(26.dp)) { Icon(Icons.Filled.Close, "إزالة", tint = Color.White, modifier = Modifier.size(16.dp)) }
                            }
                        }
                    }
                    item { ImageUploadBox(null, { images.add(it) }, label = "إضافة صورة") }
                }
                DropdownField("القسم الرئيسي", allowedCats.map { it.id as String? to it.name }, categoryId, { categoryId = it })
                DropdownField(if (sectionRequired) "القسم الفرعي (مطلوب)" else "القسم الفرعي / اللعبة",
                    (if (sectionRequired) emptyList() else listOf<Pair<String?, String>>(null to "بدون")) + sectionsForCat.map { it.id as String? to it.name },
                    sectionId, { sectionId = it })
                if (d.allowed == null) DropdownField("البائع (صاحب المتجر)",
                    listOf<Pair<String?, String>>(null to "المتجر الرئيسي (أنت)") + d.sellers.map { (k, v) -> k as String? to v }, sellerId, { sellerId = it })
                MedkTextField(name, { name = it }, "اسم المنتج")
                MedkTextField(desc, { desc = it }, "الوصف", singleLine = false, minLines = 3)
                Text("طريقة التسعير", style = MaterialTheme.typography.titleMedium)
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    listOf(com.medk.app.data.Product.PRICING_FIXED to "سعر واحد", com.medk.app.data.Product.PRICING_PACKAGES to "باقات",
                        com.medk.app.data.Product.PRICING_PER_UNIT to "كمية حرة").forEach { (k, label) ->
                        androidx.compose.material3.FilterChip(pricing == k, { pricing = k }, { Text(label) }, Modifier.weight(1f))
                    }
                }
                Text(when {
                    isPkg -> "مثال: 100 جوهرة = 250 دج، 310 جوهرة = 750 دج… العميل يختار باقة."
                    isUnit -> "مثال: كل 100 شدة = 250 دج. العميل يكتب الكمية التي يريدها ويُحسب السعر تلقائياً."
                    else -> "سعر واحد للمنتج، والعميل يختار عدد القطع."
                }, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                if (isPkg || isUnit) MedkTextField(unit, { unit = it.take(20) }, "اسم الوحدة (جوهرة، شدة، UC، كوينز…)")
                if (isPkg) {
                    pkgs.forEachIndexed { i, (a, dz, us) ->
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                            MedkTextField(a, { v -> pkgs[i] = Triple(v.filter(Char::isDigit).take(9), dz, us) }, "الكمية",
                                Modifier.weight(1f), keyboardType = KeyboardType.Number)
                            MedkTextField(dz, { v -> pkgs[i] = Triple(a, v, us) }, "دج", Modifier.weight(1f), keyboardType = KeyboardType.Decimal)
                            MedkTextField(us, { v -> pkgs[i] = Triple(a, dz, v) }, "USD", Modifier.weight(1f), keyboardType = KeyboardType.Decimal)
                            IconButton({ if (pkgs.size > 1) pkgs.removeAt(i) else pkgs[0] = Triple("", "", "") }) {
                                Icon(Icons.Filled.Close, "حذف الباقة", tint = MedkColors.Danger)
                            }
                        }
                    }
                    if (pkgs.size < 20) com.medk.app.ui.components.SecondaryButton("إضافة باقة", { pkgs.add(Triple("", "", "")) }, height = 40.dp)
                } else {
                    if (isUnit) MedkTextField(unitBase, { unitBase = it.filter(Char::isDigit).take(7) },
                        "السعر لكل كم ${unit.ifBlank { "وحدة" }}؟ (مثلاً 100)", keyboardType = KeyboardType.Number)
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        MedkTextField(priceUsd, { priceUsd = it }, if (isUnit) "سعر ${unitBase.ifBlank { "?" }} بالـ USD" else "السعر USD",
                            Modifier.weight(1f), keyboardType = KeyboardType.Decimal)
                        MedkTextField(priceDzd, { priceDzd = it }, if (isUnit) "سعر ${unitBase.ifBlank { "?" }} بالدينار" else "السعر DZD",
                            Modifier.weight(1f), keyboardType = KeyboardType.Decimal)
                    }
                    if (isUnit) Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        MedkTextField(minAmount, { minAmount = it.filter(Char::isDigit).take(9) }, "أقل كمية", Modifier.weight(1f), keyboardType = KeyboardType.Number)
                        MedkTextField(maxAmount, { maxAmount = it.filter(Char::isDigit).take(9) }, "أكبر كمية", Modifier.weight(1f), keyboardType = KeyboardType.Number)
                    }
                }
                MedkTextField(inputLabel, { inputLabel = it.take(40) }, "معلومة يكتبها العميل (اختياري) — مثلاً: ID اللاعب")
                MedkTextField(stock, { stock = it.filter(Char::isDigit) }, "المخزون (اتركه فارغاً لغير محدود)", keyboardType = KeyboardType.Number)
                SwitchRow("متاح للبيع", available, { available = it }, "إخفاء المنتج عن العملاء عند الإيقاف")
                Spacer(Modifier.height(8.dp))
            }
            Box(Modifier.navigationBarsPadding().padding(16.dp)) {
                PrimaryButton("حفظ المنتج", {
                    action.run(toast, { toast("تم حفظ المنتج"); nav.popBackStack() }) {
                        c.admin.saveProduct(existing?.id, ProductInput(
                            categoryId = categoryId!!, sectionId = sectionId, name = name.trim(), description = desc.trim().ifBlank { null },
                            priceUsd = if (isPkg) parsedPkgs.minOf { it.priceUsd } else priceUsd.toPriceOrNull()!!,
                            priceDzd = if (isPkg) parsedPkgs.minOf { it.priceDzd } else priceDzd.toPriceOrNull()!!, stock = stock.toIntOrNull(),
                            isAvailable = available, images = images.toList(), pricing = pricing, unit = unit.trim().ifBlank { null },
                            packages = if (isPkg) parsedPkgs else emptyList(), unitBase = if (isUnit) base!! else 1,
                            minAmount = mn.takeIf { isUnit }, maxAmount = mx.takeIf { isUnit }, inputLabel = inputLabel.trim().ifBlank { null },
                            sellerId = sellerId))
                    }
                }, enabled = valid, loading = busy)
            }
        }
    }
}

