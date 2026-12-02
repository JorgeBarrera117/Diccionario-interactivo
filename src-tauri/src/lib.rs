mod stem;

use serde::Serialize;
use stem::{BalancedEquation, MolarMassResult, StatsResult};

#[derive(Debug, Serialize)]
struct RuntimeInfo {
    engine: &'static str,
    version: &'static str,
    os: &'static str,
    arch: &'static str,
}

#[tauri::command]
fn get_app_runtime_info() -> RuntimeInfo {
    RuntimeInfo {
        engine: "Tauri v2 + Rust",
        version: env!("CARGO_PKG_VERSION"),
        os: std::env::consts::OS,
        arch: std::env::consts::ARCH,
    }
}

#[tauri::command]
fn rust_eval_expr(expr: String) -> Result<f64, String> {
    stem::eval_scientific_expr(&expr)
}

#[tauri::command]
fn rust_molar_mass(formula: String) -> Result<MolarMassResult, String> {
    stem::analyze_molar_mass(&formula)
}

#[tauri::command]
fn rust_balance_equation(equation: String) -> Result<BalancedEquation, String> {
    stem::balance_chemical_equation(&equation)
}

#[tauri::command]
fn rust_compute_stats(values: Vec<f64>) -> Result<StatsResult, String> {
    stem::compute_statistics(&values)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            get_app_runtime_info,
            rust_eval_expr,
            rust_molar_mass,
            rust_balance_equation,
            rust_compute_stats,
        ])
        .run(tauri::generate_context!())
        .expect("Error al iniciar SolverX con Tauri");
}
