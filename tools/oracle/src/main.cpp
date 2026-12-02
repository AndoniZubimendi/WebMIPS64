// WebMIPS64 — oráculo de comportamiento.
// SPDX-License-Identifier: AGPL-3.0-only
//
// Linkea el motor portable de QtMips64 (src/core) y emite una traza de estado
// por ciclo.  El motor TypeScript de WebMIPS64 debe producir exactamente la
// misma traza para el mismo programa y configuración.
//
// El formato es deliberadamente lineal y estable para poder compararlo con
// `diff` y para que sea fácil de generar desde TypeScript.

#include "simulator.h"

#include "types.h"

#include <algorithm>
#include <cctype>
#include <cstdint>
#include <cstdlib>
#include <fstream>
#include <iomanip>
#include <iostream>
#include <sstream>
#include <string>
#include <vector>

using namespace qtmips64;

namespace {

struct Options
{
	std::string program;
	std::string inputFile;
	unsigned codeBits = 10;
	unsigned dataBits = 10;
	unsigned addLatency = 4;
	unsigned mulLatency = 7;
	unsigned divLatency = 24;
	bool forwarding = true;
	bool delaySlot = false;
	bool branchTargetBuffer = false;
	bool registersAsNumbers = false;
	bool summary = false;
	unsigned maxCycles = 200000;
};

void usage(std::ostream& out)
{
	out <<
		"usage: webmips64-oracle <programa.s> [opciones]\n"
		"\n"
		"Opciones:\n"
		"  --codebits N       bits de memoria de código (8..13, default 10)\n"
		"  --databits N       bits de memoria de datos (4..11, default 10)\n"
		"  --add N            latencia FP ADD (2..8, default 4)\n"
		"  --mul N            latencia FP MUL (2..8, default 7)\n"
		"  --div N            latencia FP DIV (10..30, default 24)\n"
		"  --forwarding 0|1   forwarding (default 1)\n"
		"  --delayslot 0|1    delay slot (default 0)\n"
		"  --btb 0|1          branch target buffer (default 0)\n"
		"  --registernumbers 0|1  mostrar registros como números (solo CFG)\n"
		"  --input FILE       líneas de entrada para la terminal\n"
		"  --max N            máximo de ciclos (default 200000)\n"
		"  --summary          solo estado final (para programas largos)\n"
		"  --help             muestra esta ayuda\n";
}

[[noreturn]] void fail(const std::string& message)
{
	std::cerr << "webmips64-oracle: " << message << "\n";
	std::exit(2);
}

unsigned parseUnsigned(const std::string& value, const std::string& flag)
{
	try
	{
		std::size_t consumed = 0;
		const unsigned long parsed = std::stoul(value, &consumed, 10);
		if (consumed != value.size()) throw std::invalid_argument("extra");
		return static_cast<unsigned>(parsed);
	}
	catch (...)
	{
		fail("valor inválido para " + flag + ": '" + value + "'");
	}
}

bool parseBool(const std::string& value, const std::string& flag)
{
	const unsigned parsed = parseUnsigned(value, flag);
	if (parsed > 1) fail("valor inválido para " + flag + ": '" + value + "'");
	return parsed != 0;
}

Options parseOptions(const int argc, char** argv)
{
	Options options;
	if (argc < 2) usage(std::cerr), std::exit(2);

	for (int i = 1; i < argc; ++i)
	{
		const std::string arg = argv[i];
		if (arg == "--help" || arg == "-h")
		{
			usage(std::cout);
			std::exit(0);
		}
		if (arg == "--summary")
		{
			options.summary = true;
			continue;
		}
		if (arg.starts_with("--"))
		{
			const std::size_t equal = arg.find('=');
			const std::string name = arg.substr(2, equal == std::string::npos
				? std::string::npos : equal - 2);
			std::string value;
			if (equal != std::string::npos)
				value = arg.substr(equal + 1);
			else
			{
				if (i + 1 >= argc) fail("falta el valor de --" + name);
				value = argv[++i];
			}

			if (name == "codebits") options.codeBits = parseUnsigned(value, "--codebits");
			else if (name == "databits") options.dataBits = parseUnsigned(value, "--databits");
			else if (name == "add") options.addLatency = parseUnsigned(value, "--add");
			else if (name == "mul") options.mulLatency = parseUnsigned(value, "--mul");
			else if (name == "div") options.divLatency = parseUnsigned(value, "--div");
			else if (name == "forwarding") options.forwarding = parseBool(value, "--forwarding");
			else if (name == "delayslot") options.delaySlot = parseBool(value, "--delayslot");
			else if (name == "btb") options.branchTargetBuffer = parseBool(value, "--btb");
			else if (name == "registernumbers") options.registersAsNumbers = parseBool(value, "--registernumbers");
			else if (name == "input") options.inputFile = value;
			else if (name == "max") options.maxCycles = parseUnsigned(value, "--max");
			else fail("opción desconocida: --" + name);
			continue;
		}

		if (!options.program.empty()) fail("solo se acepta un programa");
		options.program = arg;
	}

	if (options.program.empty()) fail("falta el programa .s");

	if (options.codeBits < 8 || options.codeBits > 13)
		fail("--codebits debe estar entre 8 y 13");
	if (options.dataBits < 4 || options.dataBits > 11)
		fail("--databits debe estar entre 4 y 11");
	if (options.addLatency < 2 || options.addLatency > 8)
		fail("--add debe estar entre 2 y 8");
	if (options.mulLatency < 2 || options.mulLatency > 8)
		fail("--mul debe estar entre 2 y 8");
	if (options.divLatency < 10 || options.divLatency > 30)
		fail("--div debe estar entre 10 y 30");
	if (options.maxCycles == 0)
		fail("--max debe ser mayor que cero");
	if (options.delaySlot && options.branchTargetBuffer)
		fail("--delayslot y --btb son mutuamente excluyentes");

	return options;
}

std::vector<std::string> readLines(const std::string& path)
{
	std::ifstream input(path, std::ios::binary);
	if (!input) fail("no se pudo abrir el archivo de entrada: " + path);

	std::ostringstream buffer;
	buffer << input.rdbuf();
	std::string text = buffer.str();
	if (text.empty()) return {};

	std::vector<std::string> lines;
	std::size_t start = 0;
	while (start <= text.size())
	{
		const std::size_t end = text.find('\n', start);
		std::string line = end == std::string::npos
			? text.substr(start)
			: text.substr(start, end - start);
		if (!line.empty() && line.back() == '\r') line.pop_back();
		lines.push_back(line);
		if (end == std::string::npos) break;
		start = end + 1;
	}
	if (!lines.empty() && lines.back().empty() && !text.empty() && text.back() == '\n')
		lines.pop_back();
	return lines;
}

std::string hex8(const std::uint32_t value)
{
	std::ostringstream out;
	out << std::hex << std::nouppercase << std::setw(8) << std::setfill('0')
	    << value;
	return out.str();
}

std::string hex16(const std::uint64_t value)
{
	std::ostringstream out;
	out << std::hex << std::nouppercase << std::setw(16) << std::setfill('0')
	    << value;
	return out.str();
}

template <typename ByteRange>
std::string hexBytes(const ByteRange& bytes)
{
	static constexpr char digits[] = "0123456789abcdef";
	std::string out;
	out.reserve(bytes.size() * 2);
	for (const auto byte : bytes)
	{
		const auto value = static_cast<unsigned>(static_cast<unsigned char>(byte));
		out.push_back(digits[value >> 4]);
		out.push_back(digits[value & 0x0f]);
	}
	return out;
}

std::string escapeC(const std::string& text)
{
	std::string out;
	out.reserve(text.size());
	for (const unsigned char c : text)
	{
		switch (c)
		{
		case '\n': out += "\\n"; break;
		case '\\': out += "\\\\"; break;
		case '"': out += "\\\""; break;
		case '\t': out += "\\t"; break;
		default:
			if (c < 0x20 || c >= 0x7f)
			{
				static constexpr char digits[] = "0123456789abcdef";
				out += "\\x";
				out.push_back(digits[c >> 4]);
				out.push_back(digits[c & 0x0f]);
			}
			else
				out.push_back(static_cast<char>(c));
			break;
		}
	}
	return out;
}

template <typename ByteRange>
std::uint32_t fnv1a(const ByteRange& bytes)
{
	std::uint32_t hash = 0x811c9dc5u;
	for (const auto byte : bytes)
	{
		hash ^= static_cast<std::uint8_t>(byte);
		hash *= 0x01000193u;
	}
	return hash;
}

template <typename WordRange>
std::uint32_t fnvWords(const WordRange& words)
{
	std::uint32_t hash = 0x811c9dc5u;
	for (const auto word : words)
	{
		for (unsigned shift = 0; shift < 32; shift += 8)
		{
			hash ^= static_cast<std::uint8_t>((word >> shift) & 0xffu);
			hash *= 0x01000193u;
		}
	}
	return hash;
}

const char* stateName(const StepState state)
{
	switch (state)
	{
	case StepState::Running: return "RUNNING";
	case StepState::Halted: return "HALTED";
	case StepState::WaitingForInput: return "WAITING";
	}
	return "UNKNOWN";
}

void writeStage(std::ostream& out, const if_id_reg& stage)
{
	out << (stage.active ? "1," : "0,") << hex8(stage.IR);
}

void writeStage(std::ostream& out, const id_ex_reg& stage)
{
	out << (stage.active ? "1," : "0,") << hex8(stage.IR);
}

void writeStage(std::ostream& out, const ex_mem_reg& stage)
{
	out << (stage.active ? "1," : "0,") << hex8(stage.IR);
}

void writeStage(std::ostream& out, const mem_wb_reg& stage)
{
	out << (stage.active ? "1," : "0,") << hex8(stage.IR);
}

void writeHeader(Simulator& sim, const Options& options, std::ostream& out)
{
	out << "WEBMIPS64-TRACE 1\n";
	out << "CFG codebits=" << options.codeBits
	    << " databits=" << options.dataBits
	    << " add=" << options.addLatency
	    << " mul=" << options.mulLatency
	    << " div=" << options.divLatency
	    << " forwarding=" << (options.forwarding ? 1 : 0)
	    << " delayslot=" << (options.delaySlot ? 1 : 0)
	    << " btb=" << (options.branchTargetBuffer ? 1 : 0)
	    << " registersasnumbers=" << (options.registersAsNumbers ? 1 : 0)
	    << "\n";

	const processor& cpu = sim.cpu();
	out << "CODE " << hexBytes(cpu.code) << "\n";
	out << "CSTAT " << hexBytes(cpu.cstat) << "\n";
	out << "DATA " << hexBytes(cpu.data) << "\n";
	out << "DSTAT " << hexBytes(cpu.dstat) << "\n";

	const auto& codelines = sim.codelines();
	for (std::size_t i = 0; i < codelines.size(); ++i)
		out << "CL " << i << " " << codelines[i] << "\n";

	const auto& datalines = sim.datalines();
	for (std::size_t i = 0; i < datalines.size(); ++i)
		out << "DL " << i << " " << datalines[i] << "\n";
}

void writeCycle(Simulator& sim, const StepOutcome& outcome, std::ostream& out)
{
	const processor& cpu = sim.cpu();
	const pipeline& pipe = sim.pipe();
	const SimulationStats& stats = sim.stats();

	out << "C " << stats.cycles
	    << " STATE " << static_cast<int>(outcome.state)
	    << " CPU " << static_cast<int>(cpu.status)
	    << " PC " << hex8(cpu.PC)
	    << " FCC " << (cpu.fp_cc ? 1 : 0)
	    << "\n";

	out << "R";
	for (const auto& reg : cpu.rreg)
		out << " " << hex16(reg.val) << ":" << static_cast<int>(reg.source);
	out << "\n";

	out << "W";
	for (const auto& reg : cpu.wreg)
		out << " " << hex16(reg.val) << ":" << static_cast<int>(reg.source);
	out << "\n";

	out << "P IF " << (pipe.active ? "1," : "0,") << hex8(cpu.PC);
	out << " ID ";
	writeStage(out, pipe.if_id);
	out << " EX ";
	writeStage(out, pipe.integer);
	out << " A ";
	const int addCount = std::min(pipe.ADD_LATENCY, static_cast<int>(pipe.a.size()));
	for (int i = 0; i < addCount; ++i)
	{
		if (i > 0) out << ";";
		writeStage(out, pipe.a[static_cast<std::size_t>(i)]);
	}
	out << " M ";
	const int mulCount = std::min(pipe.MUL_LATENCY, static_cast<int>(pipe.m.size()));
	for (int i = 0; i < mulCount; ++i)
	{
		if (i > 0) out << ";";
		writeStage(out, pipe.m[static_cast<std::size_t>(i)]);
	}
	out << " DIV ";
	writeStage(out, pipe.div);
	out << " MEM ";
	writeStage(out, pipe.ex_mem);
	out << " WB ";
	writeStage(out, pipe.mem_wb);
	out << "\n";

	out << "S " << stats.cycles
	    << " " << stats.instructions
	    << " " << stats.loads
	    << " " << stats.stores
	    << " " << stats.raw_stalls
	    << " " << stats.waw_stalls
	    << " " << stats.war_stalls
	    << " " << stats.structural_stalls
	    << " " << stats.branch_taken_stalls
	    << " " << stats.branch_misprediction_stalls
	    << "\n";

	for (const SimulationEvent& event : outcome.events)
	{
		out << "E " << static_cast<int>(event.kind)
		    << " " << static_cast<int>(event.unit)
		    << " " << static_cast<int>(event.status)
		    << " " << event.reg
		    << "\n";
	}

	out << "T " << escapeC(sim.terminal().text()) << "\n";
	out << "MMH " << hex8(fnv1a(sim.terminal().mmio())) << "\n";
	out << "MEMH "
	    << hex8(fnv1a(cpu.code)) << " "
	    << hex8(fnv1a(cpu.data)) << " "
	    << hex8(fnv1a(cpu.dstat)) << " "
	    << hex8(fnvWords(sim.terminal().screen())) << "\n";
}

void feedInput(Simulator& sim, const std::string& line)
{
	const WORD32 mode = sim.terminal().keyboard();
	if (mode == 2)
	{
		// Modo carácter: se consume un solo byte.
		const unsigned char value = line.empty()
			? 13u : static_cast<unsigned char>(line[0]);
		sim.inputChar(value);
		return;
	}

	for (const unsigned char c : line)
		sim.inputChar(c);
	sim.inputChar(13); // Enter
}

} // namespace

int main(int argc, char** argv)
{
	const Options options = parseOptions(argc, argv);
	const std::vector<std::string> inputs = options.inputFile.empty()
		? std::vector<std::string>{}
		: readLines(options.inputFile);

	Simulator sim;
	sim.setArchitecture(options.codeBits, options.dataBits,
	                    options.addLatency, options.mulLatency,
	                    options.divLatency);
	sim.setForwarding(options.forwarding);
	sim.setDelaySlot(options.delaySlot);
	sim.setBranchTargetBuffer(options.branchTargetBuffer);
	sim.setRegistersAsNumbers(options.registersAsNumbers);

	std::string error;
	const LoadResult loaded = sim.loadFile(options.program, &error);

	if (loaded != LoadResult::Success)
	{
		std::cout << "WEBMIPS64-TRACE 1\n";
		std::cout << "CFG codebits=" << options.codeBits
		          << " databits=" << options.dataBits
		          << " add=" << options.addLatency
		          << " mul=" << options.mulLatency
		          << " div=" << options.divLatency
		          << " forwarding=" << (options.forwarding ? 1 : 0)
		          << " delayslot=" << (options.delaySlot ? 1 : 0)
		          << " btb=" << (options.branchTargetBuffer ? 1 : 0)
		          << " registersasnumbers=" << (options.registersAsNumbers ? 1 : 0)
		          << "\n";
		std::cout << "ASM ERR\n";
		std::cout << "ERR " << escapeC(error) << "\n";
		std::cout << "END ASM_ERROR 0 0\n";
		return 0;
	}

	writeHeader(sim, options, std::cout);

	std::size_t nextInput = 0;
	StepOutcome outcome;
	while (sim.stats().cycles < options.maxCycles)
	{
		outcome = sim.step();
		if (!options.summary) writeCycle(sim, outcome, std::cout);

		if (outcome.state == StepState::Halted) break;

		if (outcome.state == StepState::WaitingForInput)
		{
			if (nextInput >= inputs.size())
			{
				std::cout << "INPUT EOF\n";
				break;
			}
			feedInput(sim, inputs[nextInput++]);
		}
	}

	if (outcome.state == StepState::WaitingForInput)
	{
		// Si se cortó por EOF de entrada, se mantiene el estado de espera.
	}
	else if (outcome.state != StepState::Halted && sim.stats().cycles >= options.maxCycles)
	{
		outcome.state = StepState::Running;
	}

	if (options.summary) writeCycle(sim, outcome, std::cout);

	std::cout << "END " << stateName(outcome.state)
	          << " " << sim.stats().cycles
	          << " " << sim.stats().instructions
	          << "\n";
	return 0;
}
