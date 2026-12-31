/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'This dependency is part of a circular relationship.',
      from: {},
      to: {
        circular: true,
      },
    },
    {
      name: 'no-orphans',
      severity: 'warn',
      comment:
        'This module has no dependents. It may be unused or may be an intentional entry point.',
      from: {
        orphan: true,
        pathNot: [
          '(^|/)[.][^/]+[.](?:js|cjs|mjs|ts|cts|mts|json)$',
          '[.]d[.](?:ts|mts|cts)$',
          '(^|/)tsconfig[.]json$',
          '(^|/)(?:babel|webpack)[.]config[.](?:js|cjs|mjs|ts|cts|mts|json)$',
        ],
      },
      to: {},
    },
    {
      name: 'no-deprecated-core',
      severity: 'warn',
      comment: 'This module depends on a deprecated Node.js core module.',
      from: {},
      to: {
        dependencyTypes: ['core'],
        path: [
          '^v8/tools/codemap$',
          '^v8/tools/consarray$',
          '^v8/tools/csvparser$',
          '^v8/tools/logreader$',
          '^v8/tools/profile_view$',
          '^v8/tools/profile$',
          '^v8/tools/SourceMap$',
          '^v8/tools/splaytree$',
          '^node-inspect/lib/_inspect$',
          '^node-inspect/lib/internal/inspect_client$',
          '^node-inspect/lib/internal/inspect_repl$',
          '^punycode$',
          '^domain$',
          '^constants$',
          '^sys$',
          '^_linklist$',
          '^_stream_wrap$',
        ],
      },
    },
    {
      name: 'not-to-deprecated',
      severity: 'warn',
      comment: 'This module depends on a deprecated npm package.',
      from: {},
      to: {
        dependencyTypes: ['deprecated'],
      },
    },
    {
      name: 'no-non-package-json',
      severity: 'error',
      comment:
        'This module depends on an npm package that is not declared in its package.json.',
      from: {},
      to: {
        dependencyTypes: ['npm-no-pkg', 'npm-unknown'],
      },
    },
    {
      name: 'not-to-unresolvable',
      severity: 'error',
      comment: 'This dependency could not be resolved to a file.',
      from: {},
      to: {
        couldNotResolve: true,
      },
    },
    {
      name: 'no-duplicate-dep-types',
      severity: 'warn',
      comment:
        'This dependency is declared in more than one package.json dependency category.',
      from: {},
      to: {
        moreThanOneDependencyType: true,
        dependencyTypesNot: ['type-only', 'pre-compilation-only'],
      },
    },
    {
      name: 'not-to-spec',
      severity: 'error',
      comment: 'This module depends on a test file.',
      from: {},
      to: {
        path: '[.](?:spec|test)[.](?:js|mjs|cjs|jsx|ts|mts|cts|tsx)$',
      },
    },
    {
      name: 'not-to-dev-dep',
      severity: 'error',
      comment:
        'Production source depends on an npm package declared as a devDependency.',
      from: {
        path: '^packages/',
        pathNot: [
          '[.](?:spec|test)[.](?:js|mjs|cjs|jsx|ts|mts|cts|tsx)$',
          '^packages/web/vite[.]config[.]ts$',
        ],
      },
      to: {
        dependencyTypes: ['npm-dev'],
        dependencyTypesNot: ['type-only', 'pre-compilation-only'],
        pathNot: ['node_modules/@types/'],
      },
    },
    {
      name: 'optional-deps-used',
      severity: 'info',
      comment: 'This module uses an optional npm dependency.',
      from: {},
      to: {
        dependencyTypes: ['npm-optional'],
      },
    },
    {
      name: 'peer-deps-used',
      severity: 'warn',
      comment: 'This module uses a peer npm dependency.',
      from: {},
      to: {
        dependencyTypes: ['npm-peer'],
      },
    },
  ],

  options: {
    // Include external dependencies in analysis, but don't traverse them.
    doNotFollow: {
      path: ['(^|/)node_modules/'],
    },

    // Exclude generated workspace artifacts.
    exclude: {
      path: ['^packages/[^/]+/(?:dist|coverage|typedoc)/'],
    },

    detectJSDocImports: true,
    detectProcessBuiltinModuleCalls: true,

    // Include type-only dependencies and identify pre-compilation-only edges.
    tsPreCompilationDeps: 'specify',

    // Match the pnpm setting used in the previous project.
    // Verify workspace imports resolve to the intended source files.
    preserveSymlinks: true,

    tsConfig: {
      fileName: 'tsconfig.dependency-cruiser.json',
    },

    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      mainFields: ['module', 'main', 'types', 'typings'],
    },

    skipAnalysisNotInRules: true,

    reporterOptions: {
      dot: {
        filters: {
          // The SVG should show workspace source modules only.
          includeOnly: {
            path: '^packages/[^/]+/src/',
          },
        },

        collapsePattern: 'node_modules/(?:@[^/]+/[^/]+|[^/]+)',

        theme: {
          graph: {
            splines: 'ortho',
            nodesep: '0.35',
            ranksep: '0.65',
            pad: '0.25',
          },
          dependencies: [
            {
              criteria: {
                dependencyTypes: ['type-only'],
              },
              attributes: {
                color: '#3178C6',
                fontcolor: '#3178C6',
                penwidth: '1',
              },
            },
            {
              criteria: {
                dependencyTypes: ['pre-compilation-only'],
              },
              attributes: {
                color: '#3178C6',
                fontcolor: '#3178C6',
                penwidth: '1',
              },
            },
          ],
        },
      },

      archi: {
        collapsePattern: '^packages/[^/]+|node_modules/(?:@[^/]+/[^/]+|[^/]+)',
      },

      mermaid: {
        minify: false,
      },

      text: {
        highlightFocused: true,
      },
    },
  },
}
