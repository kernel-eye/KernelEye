---
title: SPI and extensions
description: The Service Provider Interface that every KernelEye extension implements, and how to write, register and configure your own.
section: Features
order: 6
---
KernelEye adds capabilities as plugins. The **SPI** (Service Provider Interface) is the single, fixed contract between the daemon and its plugins. An **extension** is a plugin that implements the SPI, such as the built-in [Notification](/docs/notifications/) extension. Because extensions depend only on the SPI, you add one without editing the daemon's core.

:::diagram spi

## The interface

The SPI is defined in `daemon/pkg/spi/spi.go`:

```go
type Extension interface {
    // Name returns the unique extension name, for example "notification".
    Name() string
    // Run starts the extension. It blocks until ctx is cancelled.
    Run(ctx context.Context, params ExtensionParams) error
}

type ExtensionParams struct {
    // Key-value configuration. Keys match the extension's ui.json inputs.
    Config map[string]interface{}
}
```

`ExtensionParams` has typed helpers: `GetString(key)`, `GetFloat(key)` and `GetBool(key)`. They accept values decoded from JSON or MongoDB, so `"true"`, `1` and `true` all read as true.

## How extensions run

1. At startup, the daemon takes every extension from the registry (`daemon/pkg/extensions/registry/registry.go`).
2. It starts each one in its own goroutine with `Run(ctx, params)`. The context is cancelled when the daemon shuts down. If `Run` returns an error, the daemon logs it.
3. The registry checks at startup that every entry is non-nil and has a non-empty `Name()`. The registry's return type, `[]spi.Extension`, means only SPI implementations compile.

Data flows both ways. An extension reads live node, pod and container metrics from the daemon, including the cluster-wide view from every node, and acts on them, for example by sending an alert. The console and API pass configuration back to the extension.

## Optional console metadata: `ui.json`

An extension can describe its settings in a `ui.json` file and expose it with an optional method:

```go
UIJSON() []byte
```

The API detects this method by type assertion. No extension names are hard-coded for listing.

```json
{
  "label": "Audit",
  "description": "Records scaling and routing changes.",
  "summary_keys": ["enabled"],
  "inputs": [
    { "key": "enabled", "label": "Enable audit", "type": "boolean", "default": true },
    { "key": "interval_seconds", "label": "Check interval", "type": "number", "default": 30 }
  ]
}
```

Each input has a `key`, `label` and `type` (`boolean`, `number`, `string` or `select`), and optionally `required`, `default` and `options` (`value` and `label` pairs for a `select`).

## Extension API

| Method and path | Description |
|---|---|
| `GET /api/extensions` | Every registered extension with `name`, and `label`, `description`, `inputs` and `summary_keys` from its `ui.json` |
| `GET /api/extensions/{name}/ui` | The raw `ui.json` of one extension |
| `GET`, `POST` `/api/extensions/{name}/config` | Read or save configuration |
| `POST /api/extensions/{name}/trigger` | Run the extension's check once |
| `POST /api/extensions/{name}/test` | Send a test |

The `config`, `trigger` and `test` routes are dispatched by name. In this release only `notification` implements them; other names return `404`.

## Write an extension

Each extension lives in its own folder next to the built-in one:

```text
daemon/pkg/extensions/
├── notification/      built-in extension
│   ├── extension.go
│   ├── ui.json
│   ├── ui.go
│   └── store.go
├── audit/             your extension
│   ├── extension.go
│   └── ui.json
└── registry/
    └── registry.go
```

### 1. Implement the interface

```go
package audit

import (
    "context"
    "log"
    "time"

    "<module>/pkg/spi"
    "<module>/pkg/telemetry"
)

type auditExtension struct{}

func GetExtension() spi.Extension { return &auditExtension{} }

func (e *auditExtension) Name() string { return "audit" }

func (e *auditExtension) Run(ctx context.Context, params spi.ExtensionParams) error {
    ticker := time.NewTicker(30 * time.Second)
    defer ticker.Stop()
    for {
        select {
        case <-ctx.Done():
            return nil
        case <-ticker.C:
            dns := telemetry.GetDNSMetrics()
            log.Printf("[Audit] DNS events so far: %d", dns.TotalEvents)
        }
    }
}
```

Replace `<module>` with the module path declared in `daemon/go.mod`.

Inside the daemon, extensions read metrics with the `telemetry` package: for example `telemetry.GetPodDNSMetrics()`, or `telemetry.GlobalRegistry.Get(telemetry.MetricTypeDNS)` followed by `Subscribe()` for real-time updates.

### 2. Describe its settings (optional)

Add `ui.json` and a `UIJSON() []byte` method that returns it, for example with `go:embed`.

### 3. Register it

Append it to the list in `registry.All()`. No other core file changes.

```go
func All() []spi.Extension {
    return []spi.Extension{
        notification.GetExtension(),
        audit.GetExtension(),
    }
}
```

### 4. Build and deploy

Rebuild the daemon image and upgrade your installation. See [Installing from source](/docs/install-from-source/). The extension starts with the daemon and appears in `GET /api/extensions` and in the console's **Extensions** menu.

## Current limits

- The daemon starts extensions with empty `params`. An extension that needs configuration loads it itself, as the Notification extension does from MongoDB.
- Configuration, trigger and test routes exist only for the Notification extension.
- The console lists every registered extension, but only the Notification extension has a configuration page. Generating a form from another extension's `ui.json` inputs is not implemented yet.
- Extensions are compiled into the daemon. Loading plugins at run time is not supported.
