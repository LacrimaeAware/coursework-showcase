function lac_s_curve_3d(alpha, rho, T_slice, T_external, beta, LacY, fold_LacY)
% Draw the same equilibrium curve with internal TMG as the third axis.

% A stable line on each side, with a dashed middle between the folds.
middle = false(size(LacY));
stable_LacY = LacY;
if ~isempty(fold_LacY)
    middle = LacY >= fold_LacY(1) & LacY <= fold_LacY(2);
    stable_LacY(LacY > fold_LacY(1) & LacY < fold_LacY(2)) = NaN;
end
internal_TMG = beta.*LacY;

% Solve the steady-state cubic at the external TMG of the plane.
slice_beta = 0.123*T_slice^0.6;
turning_LacY = fold_LacY;
if rho == 9
    turning_LacY = alpha/3;
end
turning_beta = sqrt((rho*turning_LacY - alpha)./(turning_LacY.^2.*(alpha - turning_LacY)));
at_turn = find(abs(turning_beta - slice_beta) <= 32*eps(slice_beta), 1);
if isempty(at_turn)
    slice_TMG = roots([1, -alpha*slice_beta, rho, -alpha*slice_beta]);
    slice_TMG = sort(real(slice_TMG(imag(slice_TMG) == 0 & real(slice_TMG) >= 0)));
else
    % At a fold, use the known double root and recover the remaining root.
    fold_TMG = turning_beta(at_turn)*turning_LacY(at_turn);
    slice_TMG = uniquetol([fold_TMG; alpha*slice_beta/fold_TMG^2], 1e-8);
end
slice_LacY = alpha*(1 + slice_TMG.^2)./(rho + slice_TMG.^2);
det_J = 1 - 2*alpha*slice_beta*(rho - 1)*slice_TMG./(rho + slice_TMG.^2).^2;
marker = repmat('s', size(slice_TMG));  % Square at a fold
marker(det_J > 1e-8) = 'o';  % Stable
marker(det_J < -1e-8) = 'd'; % Unstable

% Use logarithmic spacing to keep the low and middle points visible.
T_limit = max([40, 1.1*T_slice, 1.1*T_external(ismember(LacY, fold_LacY))]);
internal_max = max([1, internal_TMG(T_external <= T_limit), slice_TMG(:)']);
depth = log10(1 + internal_TMG);
depth_max = log10(1 + internal_max);
depth_ticks = [0, 10.^(0:floor(log10(internal_max)))];
height_limits = log10([0.85*min(LacY), 1.3*alpha]);
height_ticks = ceil(height_limits(1)):floor(height_limits(2));

% Plot the plane first so the curve and intersections stay visible.
fig = figure('Name', 'Lac operon S-curve in 3D', 'NumberTitle', 'off', ...
    'WindowStyle', 'docked', 'Color', 'white');
ax = axes('Parent', fig);
hold(ax, 'on')
stable_color = [0.12 0.43 0.69];
unstable_color = [0.80 0.34 0.10];
plane_color = [0.42 0.57 0.64];
patch(ax, T_slice*ones(1, 4), [0 0 depth_max depth_max], ...
    height_limits([1 2 2 1]), plane_color, 'FaceAlpha', 0.18, ...
    'EdgeColor', plane_color, 'DisplayName', 'Fixed external TMG');
plot3(ax, T_external, depth, log10(stable_LacY), 'Color', stable_color, ...
    'LineWidth', 2.3, 'DisplayName', 'Stable (circles)');
if any(middle)
    plot3(ax, T_external(middle), depth(middle), log10(LacY(middle)), '--', ...
        'Color', unstable_color, 'LineWidth', 2.3, 'DisplayName', 'Unstable (diamond)');
end
for k = 1:numel(slice_TMG)
    point_color = stable_color;
    if marker(k) == 'd'
        point_color = unstable_color;
    elseif marker(k) == 's'
        point_color = plane_color;
    end
    plot3(ax, T_slice, log10(1 + slice_TMG(k)), log10(slice_LacY(k)), marker(k), ...
        'MarkerFaceColor', 'white', 'MarkerEdgeColor', point_color, ...
        'MarkerSize', 8, 'LineWidth', 1.6, 'HandleVisibility', 'off');
end

xlim(ax, [0 T_limit])
ylim(ax, [0 depth_max])
zlim(ax, height_limits)
yticks(ax, log10(1 + depth_ticks))
yticklabels(ax, string(depth_ticks))
zticks(ax, height_ticks)
zticklabels(ax, string(10.^height_ticks))
xlabel(ax, 'External TMG (\muM)')
ylabel(ax, 'Internal TMG (log spacing)')
zlabel(ax, 'Steady-state LacY (log scale)')
title(ax, sprintf('Equilibria where external TMG = %g \\muM', T_slice))
legend(ax, 'Location', 'best')
grid(ax, 'on')
view(ax, -38, 25)
rotate3d(fig, 'on')
end
