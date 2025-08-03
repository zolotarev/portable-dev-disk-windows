# 🚀 Portable Development Environment

<div align="center">

[![Windows](https://img.shields.io/badge/Windows-0078D4?style=for-the-badge&logo=windows&logoColor=white)](https://www.microsoft.com/windows/)
[![Git](https://img.shields.io/badge/Git-F05032?style=for-the-badge&logo=git&logoColor=white)](https://git-scm.com/)
[![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)

**A complete, portable development environment that fits on any USB drive or portable disk**

</div>

---

## 📋 Table of Contents

- [🚀 Portable Development Environment](#-portable-development-environment)
  - [📋 Table of Contents](#-table-of-contents)
  - [✨ Features](#-features)
  - [🛠️ Included Tools](#️-included-tools)
  - [📦 Installation](#-installation)
  - [🚀 Quick Start](#-quick-start)
  - [📁 Project Structure](#-project-structure)
  - [🔧 Usage](#-usage)
  - [🎯 Available Tools](#-available-tools)
  - [⚙️ Configuration](#️-configuration)
  - [📝 Usage Tips](#-usage-tips)
  - [🤝 Contributing](#-contributing)
  - [📄 License](#-license)

---

## ✨ Features

- **🔄 Fully Portable**: Runs from any USB drive or portable disk
- **🎯 Zero Configuration**: Works immediately after cloning
- **🔒 Isolated Environment**: Keeps your system clean and separate
- **⚡ Quick Launch**: One-click startup via `_startup.cmd`
- **🛠️ Complete Toolkit**: Includes all essential development tools
- **📊 Cross-Platform**: Works on any Windows machine
- **🎨 Customizable**: Easy to extend with additional tools

---

## 🛠️ Included Tools

| Tool | Purpose | Version |
|------|---------|---------|
| **Git** | Version Control | Latest |
| **Node.js** | JavaScript Runtime | Latest LTS |
| **npm/pnpm/yarn** | Package Managers | Latest |
| **Trae** | AI-Powered IDE | Latest |
| **WebStorm** | Professional IDE | Latest |
| **Total Commander** | File Manager | Latest |
| **7-Zip** | Archive Manager | Latest |
| **WinBox** | Network Tools | Latest |
| **Zed** | Code Editor | Latest |
| **Windsurf** | AI Code Editor | Latest |

---

## 📦 Installation

### Prerequisites
- Windows 10/11 machine
- Administrator rights (for initial setup)
- Portable disk or USB drive with at least 2GB free space

### Step-by-Step Setup

1. **Connect your portable disk** (let's assume it's drive `F:`)

2. **Create the development directory**:
   ```cmd
   mkdir F:\dev
   cd F:\dev
   ```

3. **Clone the repository**:
   ```bash
   git clone https://github.com/zolotarev/portable-dev-disk-windows.git f:\dev
   ```

4. **Launch the environment**:
   - Double-click `F:\dev\_startup.cmd`
   - Or run from command line: `F:\dev\_startup.cmd`

---

## 🚀 Quick Start

### One-Click Launch
Navigate to `F:\dev\` and run `_startup.cmd` script.
```cmd
F:\dev\_startup.cmd
```

---

## 📁 Project Structure

```
f:\dev\
├── 📁 _data/              # Isolated environment data
│   ├── 📁 UserProfile/    # User profile & settings
│   ├── 📁 Temp/          # Temporary files
│   └── 📁 ...            # Other isolated directories
├── 📁 tools/             # All development tools
│   ├── 📁 Git/           # Git version control
│   ├── 📁 Node/          # Node.js runtime
│   ├── 📁 Trae/          # Trae IDE
│   ├── 📁 WebStorm/      # WebStorm IDE
│   ├── 📁 TCWL/          # Total Commander
│   └── 📁 ...            # Other tools
├── 📁 projects/          # Your projects (create this)
├── _startup.cmd          # Windows launcher
├── start.sh              # Bash launcher
├── README.md             # This file
└── LICENSE.md            # License information
```

---

## 🔧 Usage

### Starting the Environment

1. **Plug in your portable disk**
2. **Navigate to `F:\dev`**
3. **Run `_startup.cmd`**
4. **Choose your tool** from the menu

### Creating New Projects

1. **Create projects directory**:
   ```cmd
   mkdir F:\dev\projects
   ```

2. **Navigate to projects**:
   ```cmd
   cd F:\dev\projects
   ```

3. **Start your project**:
   ```bash
   # Example: Create a new Node.js project
   mkdir my-project
   cd my-project
   npm init -y
   ```

---

## 🎯 Available Tools

### Development Tools
- **Git Bash** - Complete Unix-like environment
- **CMD** - Windows command prompt
- **Node.js** - JavaScript runtime with npm/pnpm/yarn

### IDEs & Editors
- **Trae** - AI-powered IDE with advanced features
- **WebStorm** - Professional JavaScript IDE
- **Zed** - Fast, collaborative code editor
- **Windsurf** - AI-enhanced code editor

### Utilities
- **Total Commander** - Advanced file manager
- **7-Zip** - Archive management
- **WinBox** - Network administration tools

---

## ⚙️ Configuration

### Environment Variables
The environment automatically configures:
- `USERPROFILE` → `F:\dev\_data\UserProfile`
- `APPDATA` → `F:\dev\_data\UserProfile\AppData\Roaming`
- `TEMP` → `F:\dev\_data\Temp`
- `PATH` → Includes all tool directories

### Adding New Tools
1. **Download the portable version** of your tool
2. **Extract to `F:\dev\tools\`**
3. **Update `start.sh`** to include the new tool
4. **Test the integration**
5. **Push changes** to github as PullRequest

---

## 📝 Usage Tips

### 💡 Performance Tips
- **Use SSD**: Portable SSD provides better performance
- **USB 3.0+**: Ensure fast USB connection
- **Regular cleanup**: Clear `_data\Temp` periodically

### 🔧 Troubleshooting

#### Git not working?
```cmd
# Check Git installation
F:\dev\tools\Git\bin\git --version
```

#### Node.js issues?
```cmd
# Verify Node installation
F:\dev\tools\Node\node --version
```

#### Permission errors?
- Run as Administrator initially
- Check Windows Defender exclusions
- Ensure proper drive permissions

### 🎨 Customization
- **Add aliases**: Edit `start.sh` for custom commands
- **Modify menu**: Customize tool selection in `start.sh`
- **Environment tweaks**: Adjust paths in `_startup.cmd`

---

## 🤝 Contributing

We welcome contributions! Here's how you can help:

1. **Fork the repository**
2. **Create a feature branch**
3. **Make your changes**
4. **Test thoroughly**
5. **Submit a pull request**

### Areas for Contribution
- **Tool additions**: Add new portable tools
- **Documentation**: Improve guides and instructions
- **Bug fixes**: Report and fix issues
- **Features**: Enhance functionality

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE.md](LICENSE.md) file for details.

---

<div align="center">

**Happy Coding! 🚀**

*Take your development environment anywhere you go*

</div>